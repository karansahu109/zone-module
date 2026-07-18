// src/features/map/universityData.ts

import {
  area,
  booleanPointInPolygon,
  point,
} from "@turf/turf";

import type {
  Feature,
  FeatureCollection,
  GeoJsonProperties,
  MultiPolygon,
  Polygon,
} from "geojson";

export const UNIVERSITY_DATA_URL =
  `${import.meta.env.BASE_URL}data/india-universities.geojson`;

type UniversityPolygonFeature = Feature<
  Polygon | MultiPolygon,
  GeoJsonProperties
>;

export type UniversityFeatureId =
  string | number;

let universityDataPromise:
  | Promise<FeatureCollection>
  | null = null;

function isUniversityPolygon(
  feature: Feature
): feature is UniversityPolygonFeature {
  return (
    feature.geometry?.type ===
      "Polygon" ||
    feature.geometry?.type ===
      "MultiPolygon"
  );
}

function readFeatureId(
  feature: UniversityPolygonFeature
): UniversityFeatureId | null {
  /*
   * universityLayers.ts uses:
   *
   * promoteId: "@id"
   *
   * MapLibre therefore identifies the feature using the
   * properties["@id"] value. It must be preferred over
   * the top-level GeoJSON feature.id.
   */
  const promotedId =
    feature.properties?.["@id"];

  if (
    typeof promotedId ===
      "string" ||
    typeof promotedId ===
      "number"
  ) {
    return promotedId;
  }

  if (
    typeof feature.id ===
      "string" ||
    typeof feature.id ===
      "number"
  ) {
    return feature.id;
  }

  return null;
}

export function loadUniversityData(): Promise<
  FeatureCollection
> {
  if (!universityDataPromise) {
    universityDataPromise = fetch(
      UNIVERSITY_DATA_URL
    )
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(
            `Failed to load university GeoJSON: ${response.status}`
          );
        }

        const data =
          (await response.json()) as
            FeatureCollection;

        if (
          data.type !==
            "FeatureCollection" ||
          !Array.isArray(
            data.features
          )
        ) {
          throw new Error(
            "University GeoJSON is not a valid FeatureCollection"
          );
        }

        return data;
      })
      .catch((error) => {
        /*
         * Allow a later retry after a failed request.
         */
        universityDataPromise =
          null;

        throw error;
      });
  }

  return universityDataPromise;
}

/**
 * Finds the smallest university Polygon or MultiPolygon
 * containing the supplied longitude and latitude.
 */
export async function findUniversityPolygonId(
  longitude: number,
  latitude: number
): Promise<
  UniversityFeatureId | null
> {
  if (
    !Number.isFinite(longitude) ||
    !Number.isFinite(latitude)
  ) {
    return null;
  }

  const universityData =
    await loadUniversityData();

  const selectedLocation =
    point([
      longitude,
      latitude,
    ]);

  const matchingFeatures:
    UniversityPolygonFeature[] = [];

  for (
    const feature of
      universityData.features
  ) {
    if (
      !isUniversityPolygon(
        feature
      )
    ) {
      continue;
    }

    if (
      booleanPointInPolygon(
        selectedLocation,
        feature
      )
    ) {
      matchingFeatures.push(
        feature
      );
    }
  }

  if (
    matchingFeatures.length === 0
  ) {
    return null;
  }

  /*
   * Nested boundaries can contain the same coordinate.
   * The smallest matching polygon is normally the specific
   * campus rather than a larger enclosing relation.
   */
  matchingFeatures.sort(
    (first, second) =>
      area(first) -
      area(second)
  );

  for (
    const feature of
      matchingFeatures
  ) {
    const featureId =
      readFeatureId(feature);

    if (featureId !== null) {
      return featureId;
    }
  }

  return null;
}