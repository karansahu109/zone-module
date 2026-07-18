// src/features/community/PublicSubmissionZonesLayer.tsx

import {
  useEffect,
} from "react";

import maplibregl from "maplibre-gl";

import {
  usePublicSubmissionsStore,
} from "./publicSubmissionsStore";

const SOURCE_ID =
  "community-submission-zones-source";

const FILL_LAYER_ID =
  "community-submission-zones-fill";

const OUTLINE_LAYER_ID =
  "community-submission-zones-outline";

const LABEL_LAYER_ID =
  "community-submission-zones-label";

type PublicSubmissionZonesLayerProps = {
  map: maplibregl.Map;
};

function buildData(
  zones: NonNullable<
    ReturnType<
      typeof usePublicSubmissionsStore.getState
    >["selectedSubmission"]
  >["zones"],
  selectedZoneId: string | null,
  hoveredZoneId: string | null
): GeoJSON.FeatureCollection {
  return {
    type: "FeatureCollection",

    features: zones.map(
      (zone) => ({
        type: "Feature",

        id: zone.id,

        properties: {
          id: zone.id,
          name: zone.name,
          color: zone.color,

          selected:
            zone.id ===
            selectedZoneId,

          hovered:
            zone.id ===
            hoveredZoneId,
        },

        geometry:
          zone.boundary,
      })
    ),
  };
}

function readZoneId(
  event:
    maplibregl.MapLayerMouseEvent
): string | null {
  const value =
    event.features?.[0]
      ?.properties?.id;

  return typeof value === "string"
    ? value
    : null;
}

function addCoordinateToBounds(
  bounds: maplibregl.LngLatBounds,
  value: unknown
) {
  if (!Array.isArray(value)) {
    return;
  }

  if (
    value.length >= 2 &&
    typeof value[0] === "number" &&
    typeof value[1] === "number"
  ) {
    bounds.extend([
      value[0],
      value[1],
    ]);

    return;
  }

  for (const child of value) {
    addCoordinateToBounds(
      bounds,
      child
    );
  }
}

export function PublicSubmissionZonesLayer({
  map,
}: PublicSubmissionZonesLayerProps) {
  const submission =
    usePublicSubmissionsStore(
      (state) =>
        state.selectedSubmission
    );

  const selectedZoneId =
    usePublicSubmissionsStore(
      (state) =>
        state.selectedZoneId
    );

  const hoveredZoneId =
    usePublicSubmissionsStore(
      (state) =>
        state.hoveredZoneId
    );

  const selectZone =
    usePublicSubmissionsStore(
      (state) =>
        state.selectZone
    );

  const hoverZone =
    usePublicSubmissionsStore(
      (state) =>
        state.hoverZone
    );

  const zones =
    submission?.zones ?? [];

  useEffect(() => {
    const data = buildData(
      zones,
      selectedZoneId,
      hoveredZoneId
    );

    if (!map.getSource(SOURCE_ID)) {
      map.addSource(SOURCE_ID, {
        type: "geojson",
        data,
      });
    }

    if (!map.getLayer(FILL_LAYER_ID)) {
      map.addLayer({
        id: FILL_LAYER_ID,

        type: "fill",

        source: SOURCE_ID,

        paint: {
          "fill-color": [
            "coalesce",
            ["get", "color"],
            "#facc15",
          ],

          "fill-opacity": [
            "case",

            [
              "==",
              ["get", "selected"],
              true,
            ],
            0.55,

            [
              "==",
              ["get", "hovered"],
              true,
            ],
            0.43,

            0.32,
          ],
        },
      });
    }

    if (
      !map.getLayer(
        OUTLINE_LAYER_ID
      )
    ) {
      map.addLayer({
        id: OUTLINE_LAYER_ID,

        type: "line",

        source: SOURCE_ID,

        paint: {
          "line-color": [
            "coalesce",
            ["get", "color"],
            "#facc15",
          ],

          "line-width": [
            "case",

            [
              "==",
              ["get", "selected"],
              true,
            ],
            5,

            [
              "==",
              ["get", "hovered"],
              true,
            ],
            3.5,

            2.25,
          ],
        },
      });
    }

    if (
      !map.getLayer(
        LABEL_LAYER_ID
      )
    ) {
      map.addLayer({
        id: LABEL_LAYER_ID,

        type: "symbol",

        source: SOURCE_ID,

        layout: {
          "text-field": [
            "get",
            "name",
          ],

          "text-size": 13,

          "text-anchor":
            "center",

          "text-max-width": 12,
        },

        paint: {
          "text-color":
            "#ffffff",

          "text-halo-color":
            "#111827",

          "text-halo-width": 2,
        },
      });
    }

    function handleClick(
      event:
        maplibregl.MapLayerMouseEvent
    ) {
      selectZone(
        readZoneId(event)
      );
    }

    function handleMouseMove(
      event:
        maplibregl.MapLayerMouseEvent
    ) {
      map.getCanvas().style.cursor =
        "pointer";

      hoverZone(
        readZoneId(event)
      );
    }

    function handleMouseLeave() {
      map.getCanvas().style.cursor =
        "";

      hoverZone(null);
    }

    map.on(
      "click",
      FILL_LAYER_ID,
      handleClick
    );

    map.on(
      "mousemove",
      FILL_LAYER_ID,
      handleMouseMove
    );

    map.on(
      "mouseleave",
      FILL_LAYER_ID,
      handleMouseLeave
    );

    return () => {
      map.off(
        "click",
        FILL_LAYER_ID,
        handleClick
      );

      map.off(
        "mousemove",
        FILL_LAYER_ID,
        handleMouseMove
      );

      map.off(
        "mouseleave",
        FILL_LAYER_ID,
        handleMouseLeave
      );

      map.getCanvas().style.cursor =
        "";

      for (const layerId of [
        LABEL_LAYER_ID,
        OUTLINE_LAYER_ID,
        FILL_LAYER_ID,
      ]) {
        if (map.getLayer(layerId)) {
          map.removeLayer(layerId);
        }
      }

      if (map.getSource(SOURCE_ID)) {
        map.removeSource(SOURCE_ID);
      }
    };
  }, [
    map,
    selectZone,
    hoverZone,
  ]);

  useEffect(() => {
    const source =
      map.getSource(SOURCE_ID) as
        | maplibregl.GeoJSONSource
        | undefined;

    source?.setData(
      buildData(
        zones,
        selectedZoneId,
        hoveredZoneId
      )
    );
  }, [
    map,
    zones,
    selectedZoneId,
    hoveredZoneId,
  ]);

  useEffect(() => {
    if (zones.length === 0) {
      return;
    }

    const bounds =
      new maplibregl.LngLatBounds();

    for (const zone of zones) {
      addCoordinateToBounds(
        bounds,
        zone.boundary.coordinates
      );
    }

    if (!bounds.isEmpty()) {
      map.fitBounds(bounds, {
        padding: 90,
        duration: 800,
        maxZoom: 17,
      });
    }
  }, [
    map,
    submission?.id,
    zones,
  ]);

  return null;
}