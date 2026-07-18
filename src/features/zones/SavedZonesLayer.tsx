// src/features/zones/SavedZonesLayer.tsx

import {
  useEffect,
} from "react";

import type maplibregl from "maplibre-gl";

import {
  useProjectZonesStore,
} from "./projectZonesStore";

import {
  useZoneEditorStore,
} from "./zoneEditorStore";

import type {
  SavedZone,
} from "./zoneTypes";

const SOURCE_ID =
  "saved-project-zones-source";

const FILL_LAYER_ID =
  "saved-project-zones-fill";

const OUTLINE_LAYER_ID =
  "saved-project-zones-outline";

const LABEL_LAYER_ID =
  "saved-project-zones-label";

type SavedZonesLayerProps = {
  map: maplibregl.Map;
};

function buildFeatureCollection(
  zones: SavedZone[],
  selectedZoneId: string | null,
  hoveredZoneId: string | null,
  editingZoneId: string | null
): GeoJSON.FeatureCollection {
  return {
    type: "FeatureCollection",

    features: zones
      .filter(
        (zone) =>
          zone.id !== editingZoneId
      )
      .map((zone) => ({
        type: "Feature",

        id: zone.id,

        properties: {
          id: zone.id,
          name: zone.name,

          description:
            zone.description,

          color:
            zone.color,

          selected:
            zone.id ===
            selectedZoneId,

          hovered:
            zone.id ===
            hoveredZoneId,
        },

        geometry:
          zone.boundary,
      })),
  };
}

function readZoneId(
  event:
    maplibregl.MapLayerMouseEvent
): string | null {
  const feature =
    event.features?.[0];

  if (!feature) {
    return null;
  }

  const properties =
    feature.properties as
      | Record<string, unknown>
      | null
      | undefined;

  return typeof properties?.id ===
    "string"
    ? properties.id
    : null;
}

function getSource(
  map: maplibregl.Map
): maplibregl.GeoJSONSource | null {
  const source =
    map.getSource(SOURCE_ID);

  return source
    ? source as
        maplibregl.GeoJSONSource
    : null;
}

function ensureLayers(
  map: maplibregl.Map,
  data: GeoJSON.FeatureCollection
) {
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
          0.5,

          [
            "==",
            ["get", "hovered"],
            true,
          ],
          0.4,

          0.3,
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

  if (!map.getLayer(LABEL_LAYER_ID)) {
    map.addLayer({
      id: LABEL_LAYER_ID,

      type: "symbol",

      source: SOURCE_ID,

      minzoom: 13,

      layout: {
        "text-field": [
          "get",
          "name",
        ],

        "text-size": [
          "case",

          [
            "==",
            ["get", "selected"],
            true,
          ],
          15,

          13,
        ],

        "text-anchor":
          "center",

        "text-max-width": 12,

        "text-allow-overlap":
          false,
      },

      paint: {
        "text-color":
          "#ffffff",

        "text-halo-color":
          "#111827",

        "text-halo-width": [
          "case",

          [
            "==",
            ["get", "selected"],
            true,
          ],
          3,

          2,
        ],
      },
    });
  }
}

export function SavedZonesLayer({
  map,
}: SavedZonesLayerProps) {
  const zones =
    useProjectZonesStore(
      (state) => state.zones
    );

  const selectedZoneId =
    useProjectZonesStore(
      (state) =>
        state.selectedZoneId
    );

  const hoveredZoneId =
    useProjectZonesStore(
      (state) =>
        state.hoveredZoneId
    );

  const selectZone =
    useProjectZonesStore(
      (state) =>
        state.selectZone
    );

  const hoverZone =
    useProjectZonesStore(
      (state) =>
        state.hoverZone
    );

  const editingZoneId =
    useZoneEditorStore(
      (state) =>
        state.editingZoneId
    );

  useEffect(() => {
    const initialData =
      buildFeatureCollection(
        zones,
        selectedZoneId,
        hoveredZoneId,
        editingZoneId
      );

    ensureLayers(
      map,
      initialData
    );

    function handleClick(
      event:
        maplibregl.MapLayerMouseEvent
    ) {
      const zoneId =
        readZoneId(event);

      if (zoneId) {
        selectZone(zoneId);
      }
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
    getSource(map)?.setData(
      buildFeatureCollection(
        zones,
        selectedZoneId,
        hoveredZoneId,
        editingZoneId
      )
    );
  }, [
    map,
    zones,
    selectedZoneId,
    hoveredZoneId,
    editingZoneId,
  ]);

  return null;
}