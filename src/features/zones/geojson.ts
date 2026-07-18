// src/features/zones/geojson.ts

import maplibregl from "maplibre-gl";

import type {
  GeoJSONFeatureCollection,
  GeoJSONPolygon,
  LngLat,
} from "../../types/geo";

type EmptyProperties = Record<string, never>;

export function emptyFeatureCollection(): GeoJSONFeatureCollection<
  never,
  EmptyProperties
> {
  return {
    type: "FeatureCollection",
    features: [],
  };
}

export function pointsToPolygon(
  points: LngLat[]
): GeoJSONPolygon {
  if (points.length < 3) {
    throw new Error(
      "A polygon requires at least three points"
    );
  }

  const firstPoint = points[0];

  if (!firstPoint) {
    throw new Error(
      "A polygon requires a first point"
    );
  }

  const ring: LngLat[] = [
    ...points,
    firstPoint,
  ];

  return {
    type: "Polygon",
    coordinates: [ring],
  };
}

export function buildDraftPolygonFeatureCollection(
  points: LngLat[],
  isClosed: boolean
): GeoJSON.FeatureCollection {
  if (!isClosed || points.length < 3) {
    return {
      type: "FeatureCollection",
      features: [],
    };
  }

  return {
    type: "FeatureCollection",

    features: [
      {
        type: "Feature",
        properties: {},
        geometry: pointsToPolygon(points),
      },
    ],
  };
}

export function buildDraftLineFeatureCollection(
  points: LngLat[],
  isClosed: boolean
): GeoJSON.FeatureCollection {
  if (points.length < 2) {
    return {
      type: "FeatureCollection",
      features: [],
    };
  }

  const firstPoint = points[0];

  if (!firstPoint) {
    return {
      type: "FeatureCollection",
      features: [],
    };
  }

  const coordinates: LngLat[] = isClosed
    ? [...points, firstPoint]
    : [...points];

  return {
    type: "FeatureCollection",

    features: [
      {
        type: "Feature",
        properties: {},

        geometry: {
          type: "LineString",
          coordinates,
        },
      },
    ],
  };
}

export function buildPointerLineFeatureCollection(
  points: LngLat[],
  pointerLngLat: LngLat | null,
  isClosed: boolean
): GeoJSON.FeatureCollection {
  if (
    isClosed ||
    !pointerLngLat ||
    points.length === 0
  ) {
    return {
      type: "FeatureCollection",
      features: [],
    };
  }

  const lastPoint =
    points[points.length - 1];

  if (!lastPoint) {
    return {
      type: "FeatureCollection",
      features: [],
    };
  }

  return {
    type: "FeatureCollection",

    features: [
      {
        type: "Feature",
        properties: {},

        geometry: {
          type: "LineString",

          coordinates: [
            lastPoint,
            pointerLngLat,
          ],
        },
      },
    ],
  };
}

export function buildDraftHandlesFeatureCollection(
  map: maplibregl.Map,
  points: LngLat[],
  isClosed: boolean
): GeoJSON.FeatureCollection {
  const features: GeoJSON.Feature[] = [];

  /*
   * Render every existing polygon/polyline vertex.
   */
  points.forEach((point, index) => {
    features.push({
      type: "Feature",

      properties: {
        kind: "vertex",
        index,
        isFirst: index === 0,
      },

      geometry: {
        type: "Point",
        coordinates: point,
      },
    });
  });

  /*
   * An open boundary with two points has one segment.
   * A closed polygon has one additional segment connecting
   * the last point back to the first point.
   */
  if (points.length >= 2) {
    const segmentCount = isClosed
      ? points.length
      : points.length - 1;

    for (
      let segmentIndex = 0;
      segmentIndex < segmentCount;
      segmentIndex += 1
    ) {
      const startPoint =
        points[segmentIndex];

      const endIndex = isClosed
        ? (segmentIndex + 1) %
          points.length
        : segmentIndex + 1;

      const endPoint =
        points[endIndex];

      if (!startPoint || !endPoint) {
        continue;
      }

      /*
       * Calculate the midpoint in projected screen coordinates.
       * This keeps the midpoint visually centered when the map
       * is zoomed, pitched, or using the Mercator projection.
       */
      const projectedStart =
        map.project(startPoint);

      const projectedEnd =
        map.project(endPoint);

      const projectedMidpoint =
        new maplibregl.Point(
          (
            projectedStart.x +
            projectedEnd.x
          ) / 2,

          (
            projectedStart.y +
            projectedEnd.y
          ) / 2
        );

      const midpointLngLat =
        map.unproject(
          projectedMidpoint
        );

      features.push({
        type: "Feature",

        properties: {
          kind: "midpoint",

          /*
           * The editor inserts the new vertex immediately
           * after this segment's starting vertex.
           */
          insertAfter:
            segmentIndex,
        },

        geometry: {
          type: "Point",

          coordinates: [
            midpointLngLat.lng,
            midpointLngLat.lat,
          ],
        },
      });
    }
  }

  return {
    type: "FeatureCollection",
    features,
  };
}

export function isNearFirstPoint(
  map: maplibregl.Map,
  candidate: LngLat,
  firstPoint: LngLat,
  thresholdPixels = 18
): boolean {
  const candidatePixel =
    map.project(candidate);

  const firstPixel =
    map.project(firstPoint);

  const horizontalDistance =
    candidatePixel.x - firstPixel.x;

  const verticalDistance =
    candidatePixel.y - firstPixel.y;

  const distance = Math.sqrt(
    horizontalDistance ** 2 +
      verticalDistance ** 2
  );

  return distance <= thresholdPixels;
}