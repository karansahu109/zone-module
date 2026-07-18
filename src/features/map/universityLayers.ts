// src/features/map/universityLayers.ts

import type maplibregl from "maplibre-gl";

import {
  UNIVERSITY_DATA_URL,
} from "./universityData";

import type {
  UniversityFeatureId,
} from "./universityData";

const UNIVERSITY_SOURCE_ID =
  "india-universities";

const UNIVERSITY_FILL_LAYER_ID =
  "university-boundaries-fill";

const UNIVERSITY_OUTLINE_LAYER_ID =
  "university-boundaries-outline";

const UNIVERSITY_POINT_LAYER_ID =
  "university-locations-point";

const selectedUniversityByMap =
  new WeakMap<
    maplibregl.Map,
    UniversityFeatureId
  >();

export function addUniversityLayers(
  map: maplibregl.Map
): void {
  if (
    !map.getSource(
      UNIVERSITY_SOURCE_ID
    )
  ) {
    map.addSource(
      UNIVERSITY_SOURCE_ID,
      {
        type: "geojson",

        data:
          UNIVERSITY_DATA_URL,

        /*
         * The GeoJSON must contain a stable @id property,
         * such as:
         *
         * "@id": "relation/3695425"
         */
        promoteId: "@id",
      }
    );
  }

  if (
    !map.getLayer(
      UNIVERSITY_FILL_LAYER_ID
    )
  ) {
    map.addLayer({
      id:
        UNIVERSITY_FILL_LAYER_ID,

      type: "fill",

      source:
        UNIVERSITY_SOURCE_ID,

      /*
       * MapLibre treats Polygon and MultiPolygon source
       * features as the Polygon style geometry type.
       */
      filter: [
        "==",
        ["geometry-type"],
        "Polygon",
      ],

      paint: {
        "fill-color": [
          "case",

          [
            "boolean",
            [
              "feature-state",
              "selected",
            ],
            false,
          ],

          /*
           * Selected university.
           */
          "#f97316",

          /*
           * All other universities.
           */
          "#3b82f6",
        ],

        "fill-opacity": [
          "case",

          [
            "boolean",
            [
              "feature-state",
              "selected",
            ],
            false,
          ],

          0.3,
          0.05,
        ],

        "fill-color-transition": {
          duration: 250,
          delay: 0,
        },

        "fill-opacity-transition": {
          duration: 250,
          delay: 0,
        },
      },
    });
  }

  if (
    !map.getLayer(
      UNIVERSITY_OUTLINE_LAYER_ID
    )
  ) {
    map.addLayer({
      id:
        UNIVERSITY_OUTLINE_LAYER_ID,

      type: "line",

      source:
        UNIVERSITY_SOURCE_ID,

      filter: [
        "==",
        ["geometry-type"],
        "Polygon",
      ],

      paint: {
        "line-color": [
          "case",

          [
            "boolean",
            [
              "feature-state",
              "selected",
            ],
            false,
          ],

          "#c2410c",
          "#2563eb",
        ],

        "line-width": [
          "case",

          [
            "boolean",
            [
              "feature-state",
              "selected",
            ],
            false,
          ],

          4,

          [
            "interpolate",
            ["linear"],
            ["zoom"],

            8,
            0.7,

            13,
            1.2,

            17,
            2,
          ],
        ],

        "line-opacity": [
          "case",

          [
            "boolean",
            [
              "feature-state",
              "selected",
            ],
            false,
          ],

          1,
          0.55,
        ],

        "line-color-transition": {
          duration: 250,
          delay: 0,
        },

        "line-width-transition": {
          duration: 250,
          delay: 0,
        },
      },
    });
  }

  /*
   * Point-only university features remain visible, but the
   * selection mechanism currently targets campus polygons.
   */
  if (
    !map.getLayer(
      UNIVERSITY_POINT_LAYER_ID
    )
  ) {
    map.addLayer({
      id:
        UNIVERSITY_POINT_LAYER_ID,

      type: "circle",

      source:
        UNIVERSITY_SOURCE_ID,

      filter: [
        "==",
        ["geometry-type"],
        "Point",
      ],

      paint: {
        "circle-color":
          "#3b82f6",

        "circle-radius": [
          "interpolate",
          ["linear"],
          ["zoom"],

          8,
          2,

          12,
          3,

          16,
          5,

          20,
          7,
        ],

        "circle-opacity": 0.6,

        "circle-stroke-color":
          "#ffffff",

        "circle-stroke-width":
          1,
      },
    });
  }
}

export async function waitForUniversitySourceReady(
  map: maplibregl.Map,
  timeoutMilliseconds = 5000
): Promise<void> {
  const startedAt =
    Date.now();

  while (
    map.getSource(
      UNIVERSITY_SOURCE_ID
    ) &&
    !map.isSourceLoaded(
      UNIVERSITY_SOURCE_ID
    )
  ) {
    if (
      Date.now() - startedAt >=
      timeoutMilliseconds
    ) {
      return;
    }

    await new Promise<void>(
      (resolve) => {
        window.setTimeout(
          resolve,
          50
        );
      }
    );
  }
}

export function setSelectedUniversityPolygon(
  map: maplibregl.Map,
  featureId:
    | UniversityFeatureId
    | null
): void {
  if (
    !map.getSource(
      UNIVERSITY_SOURCE_ID
    )
  ) {
    return;
  }

  const previousFeatureId =
    selectedUniversityByMap.get(
      map
    );

  /*
   * The requested university is already selected.
   */
  if (
    featureId !== null &&
    previousFeatureId ===
      featureId
  ) {
    return;
  }

  /*
   * Restore the previously selected university.
   */
  if (
    previousFeatureId !==
    undefined
  ) {
    map.removeFeatureState(
      {
        source:
          UNIVERSITY_SOURCE_ID,

        id:
          previousFeatureId,
      },

      "selected"
    );

    selectedUniversityByMap.delete(
      map
    );
  }

  /*
   * Null means there is currently no selected university.
   */
  if (featureId === null) {
    return;
  }

  map.setFeatureState(
    {
      source:
        UNIVERSITY_SOURCE_ID,

      id:
        featureId,
    },

    {
      selected: true,
    }
  );

  selectedUniversityByMap.set(
    map,
    featureId
  );
}

export function clearUniversitySelection(
  map: maplibregl.Map
): void {
  setSelectedUniversityPolygon(
    map,
    null
  );
}