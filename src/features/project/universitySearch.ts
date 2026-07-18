// src/features/project/universitySearch.ts

import type {
  UniversitySearchResult,
} from "./projectTypes";

type MapTilerFeature = {
  id?: unknown;

  text?: unknown;
  place_name?: unknown;

  center?: unknown;

  place_type?: unknown;
  relevance?: unknown;

  geometry?: {
    coordinates?: unknown;
  };

  properties?: Record<string, unknown>;
};

type MapTilerResponse = {
  features?: MapTilerFeature[];
};

type RankedUniversityResult = {
  result: UniversitySearchResult;
  score: number;
};

const UNIVERSITY_TERMS = [
  "university",
  "college",
  "institute",
  "institution",
  "campus",
  "academy",
  "polytechnic",
  "vidyapeeth",
  "vidyalaya",
  "mahavidyalaya",
  "विश्वविद्यालय",
  "महाविद्यालय",
  "संस्थान",
];

const ACRONYM_STOP_WORDS = new Set([
  "of",
  "the",
  "and",
  "for",
  "in",
  "at",
  "deemed",
  "to",
  "be",
]);

function readString(
  value: unknown
): string {
  return typeof value === "string"
    ? value.trim()
    : "";
}

function readNumber(
  value: unknown
): number {
  const numberValue = Number(value);

  return Number.isFinite(numberValue)
    ? numberValue
    : 0;
}

function normalizeText(
  value: string
): string {
  return value
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(
      /[^a-z0-9\u0900-\u097f]+/g,
      " "
    )
    .replace(/\s+/g, " ")
    .trim();
}

function compactText(
  value: string
): string {
  return normalizeText(value).replace(
    /\s+/g,
    ""
  );
}

function getTokens(
  value: string
): string[] {
  return normalizeText(value)
    .split(" ")
    .filter(Boolean);
}

function buildAcronym(
  value: string
): string {
  return getTokens(value)
    .filter(
      (token) =>
        !ACRONYM_STOP_WORDS.has(token)
    )
    .map((token) => token[0] ?? "")
    .join("");
}

function readCoordinates(
  feature: MapTilerFeature
): [number, number] | null {
  const center = feature.center;

  if (
    Array.isArray(center) &&
    center.length >= 2
  ) {
    const lng = Number(center[0]);
    const lat = Number(center[1]);

    if (
      Number.isFinite(lng) &&
      Number.isFinite(lat)
    ) {
      return [lng, lat];
    }
  }

  const coordinates =
    feature.geometry?.coordinates;

  if (
    Array.isArray(coordinates) &&
    coordinates.length >= 2
  ) {
    const lng = Number(coordinates[0]);
    const lat = Number(coordinates[1]);

    if (
      Number.isFinite(lng) &&
      Number.isFinite(lat)
    ) {
      return [lng, lat];
    }
  }

  return null;
}

function readPlaceTypes(
  feature: MapTilerFeature
): string[] {
  if (
    Array.isArray(feature.place_type)
  ) {
    return feature.place_type
      .map(readString)
      .filter(Boolean)
      .map((value) =>
        value.toLowerCase()
      );
  }

  const singlePlaceType =
    readString(feature.place_type);

  return singlePlaceType
    ? [singlePlaceType.toLowerCase()]
    : [];
}

function readFeatureName(
  feature: MapTilerFeature
): string {
  return (
    readString(feature.text) ||
    readString(
      feature.properties?.name
    ) ||
    readString(feature.place_name)
  );
}

function readFeatureAddress(
  feature: MapTilerFeature,
  name: string
): string {
  const explicitAddress =
    readString(
      feature.properties?.address
    );

  if (explicitAddress) {
    return explicitAddress;
  }

  const placeName =
    readString(feature.place_name);

  if (!placeName) {
    return name;
  }

  const normalizedPlaceName =
    placeName.toLowerCase();

  const normalizedName =
    name.toLowerCase();

  if (
    normalizedPlaceName.startsWith(
      normalizedName
    )
  ) {
    const remainder = placeName
      .slice(name.length)
      .replace(/^[,\s-]+/, "")
      .trim();

    return remainder || placeName;
  }

  return placeName;
}

function buildFeatureSearchText(
  feature: MapTilerFeature,
  name: string,
  address: string
): string {
  return [
    name,
    address,

    feature.text,
    feature.place_name,

    feature.properties?.name,
    feature.properties?.category,
    feature.properties?.class,
    feature.properties?.subclass,
    feature.properties?.kind,
    feature.properties?.type,
    feature.properties?.amenity,
  ]
    .map(readString)
    .filter(Boolean)
    .join(" ");
}

function containsUniversitySignal(
  value: string
): boolean {
  const normalized =
    normalizeText(value);

  return UNIVERSITY_TERMS.some(
    (term) =>
      normalized.includes(
        normalizeText(term)
      )
  );
}

function allQueryTokensMatch(
  query: string,
  candidate: string
): boolean {
  const queryTokens =
    getTokens(query);

  const normalizedCandidate =
    normalizeText(candidate);

  if (queryTokens.length === 0) {
    return false;
  }

  return queryTokens.every(
    (token) =>
      normalizedCandidate.includes(
        token
      )
  );
}

function matchesAcronym(
  query: string,
  name: string
): boolean {
  const queryTokens =
    getTokens(query);

  const nameTokens =
    getTokens(name);

  if (
    queryTokens.length === 0 ||
    nameTokens.length === 0
  ) {
    return false;
  }

  const firstQueryToken =
    queryTokens[0];

  if (
    !firstQueryToken ||
    firstQueryToken.length > 8
  ) {
    return false;
  }

  const nameAcronym =
    buildAcronym(name);

  if (
    !nameAcronym.startsWith(
      firstQueryToken
    )
  ) {
    return false;
  }

  const remainingQueryTokens =
    queryTokens.slice(1);

  const normalizedName =
    normalizeText(name);

  return remainingQueryTokens.every(
    (token) =>
      normalizedName.includes(token)
  );
}

function calculateResultScore(
  feature: MapTilerFeature,
  result: UniversitySearchResult,
  rawQuery: string
): number {
  const normalizedQuery =
    normalizeText(rawQuery);

  const normalizedName =
    normalizeText(result.name);

  const compactQuery =
    compactText(rawQuery);

  const compactName =
    compactText(result.name);

  const completeSearchText =
    buildFeatureSearchText(
      feature,
      result.name,
      result.address
    );

  const placeTypes =
    readPlaceTypes(feature);

  const relevance = Math.max(
    0,
    Math.min(
      1,
      readNumber(feature.relevance)
    )
  );

  let score = 0;

  /*
   * MapTiler's own relevance signal.
   */
  score += relevance * 30;

  /*
   * Exact and unambiguous name matches.
   */
  if (
    normalizedName === normalizedQuery
  ) {
    score += 100;
  } else if (
    compactName === compactQuery
  ) {
    score += 95;
  } else if (
    normalizedName.startsWith(
      normalizedQuery
    )
  ) {
    score += 70;
  } else if (
    normalizedName.includes(
      normalizedQuery
    )
  ) {
    score += 55;
  }

  /*
   * Handles searches such as:
   * NIT Delhi
   * IIT Delhi
   * JNU
   * DU
   */
  if (
    matchesAcronym(
      rawQuery,
      result.name
    )
  ) {
    score += 75;
  }

  /*
   * Multi-token matching, regardless of order.
   */
  if (
    allQueryTokensMatch(
      rawQuery,
      completeSearchText
    )
  ) {
    score += 40;
  }

  /*
   * University terminology is a positive signal,
   * never a requirement.
   */
  if (
    containsUniversitySignal(
      completeSearchText
    )
  ) {
    score += 65;
  }

  /*
   * Indian universities are frequently indexed
   * as POIs, so POIs receive a ranking bonus.
   */
  if (placeTypes.includes("poi")) {
    score += 30;
  }

  /*
   * Address results remain usable but should
   * generally rank below a relevant POI.
   */
  if (
    placeTypes.includes("address")
  ) {
    score += 5;
  }

  return score;
}

function mapFeature(
  feature: MapTilerFeature,
  rawQuery: string
): RankedUniversityResult | null {
  const coordinates =
    readCoordinates(feature);

  if (!coordinates) {
    return null;
  }

  const name =
    readFeatureName(feature);

  if (!name) {
    return null;
  }

  const [centerLng, centerLat] =
    coordinates;

  const address =
    readFeatureAddress(
      feature,
      name
    );

  const providerPlaceId =
    readString(feature.id) ||
    [
      normalizeText(name),
      centerLng.toFixed(6),
      centerLat.toFixed(6),
    ].join(":");

  const result: UniversitySearchResult =
    {
      provider: "maptiler",

      providerPlaceId,

      name,
      address,

      centerLng,
      centerLat,
    };

  return {
    result,

    score: calculateResultScore(
      feature,
      result,
      rawQuery
    ),
  };
}

function createDuplicateKey(
  result: UniversitySearchResult
): string {
  return [
    normalizeText(result.name),
    result.centerLng.toFixed(4),
    result.centerLat.toFixed(4),
  ].join(":");
}

function rankAndRemoveDuplicates(
  features: MapTilerFeature[],
  rawQuery: string
): UniversitySearchResult[] {
  const rankedResults = features
    .map((feature) =>
      mapFeature(feature, rawQuery)
    )
    .filter(
      (
        item
      ): item is RankedUniversityResult =>
        item !== null
    )
    .sort(
      (first, second) =>
        second.score - first.score
    );

  const seenIds =
    new Set<string>();

  const seenLocations =
    new Set<string>();

  const results:
    UniversitySearchResult[] = [];

  for (const item of rankedResults) {
    const id =
      item.result.providerPlaceId;

    const locationKey =
      createDuplicateKey(
        item.result
      );

    if (
      seenIds.has(id) ||
      seenLocations.has(locationKey)
    ) {
      continue;
    }

    seenIds.add(id);
    seenLocations.add(locationKey);

    results.push(item.result);
  }

  return results;
}

async function fetchMapTilerFeatures(
  query: string,
  apiKey: string,
  signal?: AbortSignal,
  includeTypeFilter = true
): Promise<MapTilerFeature[]> {
  const url = new URL(
    `https://api.maptiler.com/geocoding/${encodeURIComponent(
      query
    )}.json`
  );

  url.searchParams.set(
    "key",
    apiKey
  );

  url.searchParams.set(
    "country",
    "in"
  );

  url.searchParams.set(
    "language",
    "en"
  );

  url.searchParams.set(
    "limit",
    "10"
  );

  url.searchParams.set(
    "autocomplete",
    "true"
  );

  url.searchParams.set(
    "fuzzyMatch",
    "true"
  );

  /*
   * POI must be included explicitly.
   * We also retain place and address results
   * instead of restricting the search to POIs.
   */
  if (includeTypeFilter) {
    url.searchParams.set(
      "types",
      "poi,place,address"
    );
  }

  const response = await fetch(
    url.toString(),
    {
      signal,
    }
  );

  if (!response.ok) {
    throw new Error(
      `University search failed with status ${response.status}`
    );
  }

  const payload =
    (await response.json()) as
      MapTilerResponse;

  return Array.isArray(
    payload.features
  )
    ? payload.features
    : [];
}

export async function searchUniversities(
  rawQuery: string,
  signal?: AbortSignal
): Promise<
  UniversitySearchResult[]
> {
  const query = rawQuery.trim();

  if (query.length < 2) {
    return [];
  }

  const apiKey =
    import.meta.env
      .VITE_MAPTILER_KEY;

  if (!apiKey) {
    throw new Error(
      "Missing VITE_MAPTILER_KEY in .env.local"
    );
  }

  /*
   * Primary search explicitly includes POIs.
   */
  const primaryFeatures =
    await fetchMapTilerFeatures(
      query,
      apiKey,
      signal,
      true
    );

  let combinedFeatures =
    primaryFeatures;

  /*
   * Fall back to MapTiler's default type configuration
   * only when the POI/place/address search returns
   * nothing usable.
   */
  if (primaryFeatures.length === 0) {
    combinedFeatures =
      await fetchMapTilerFeatures(
        query,
        apiKey,
        signal,
        false
      );
  }

  return rankAndRemoveDuplicates(
    combinedFeatures,
    query
  );
}