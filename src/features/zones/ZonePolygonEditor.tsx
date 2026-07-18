// src/features/zones/ZonePolygonEditor.tsx

import {
  useEffect,
  useRef,
} from "react";

import type maplibregl from "maplibre-gl";

import type {
  LngLat,
} from "../../types/geo";

import {
  buildDraftHandlesFeatureCollection,
  buildDraftLineFeatureCollection,
  buildDraftPolygonFeatureCollection,
  buildPointerLineFeatureCollection,
  emptyFeatureCollection,
  isNearFirstPoint,
} from "./geojson";

import {
  useZoneEditorStore,
} from "./zoneEditorStore";

const DRAFT_POLYGON_SOURCE =
  "zone-draft-polygon-source";

const DRAFT_LINE_SOURCE =
  "zone-draft-line-source";

const DRAFT_POINTER_LINE_SOURCE =
  "zone-draft-pointer-line-source";

const DRAFT_HANDLES_SOURCE =
  "zone-draft-handles-source";

const DRAFT_FILL_LAYER =
  "zone-draft-fill-layer";

const DRAFT_LINE_LAYER =
  "zone-draft-line-layer";

const DRAFT_POINTER_LINE_LAYER =
  "zone-draft-pointer-line-layer";

const DRAFT_MIDPOINT_LAYER =
  "zone-draft-midpoint-layer";

const DRAFT_VERTEX_LAYER =
  "zone-draft-vertex-layer";

const DRAFT_FIRST_VERTEX_LAYER =
  "zone-draft-first-vertex-layer";

type DragState = {
  index: number;
} | null;

type ZonePolygonEditorProps = {
  map: maplibregl.Map;
};

function getGeoJsonSource(
  map: maplibregl.Map,
  sourceId: string
) {
  return map.getSource(
    sourceId
  ) as
    | maplibregl.GeoJSONSource
    | undefined;
}

function ensureDraftSources(
  map: maplibregl.Map
) {
  const sources = [
    DRAFT_POLYGON_SOURCE,
    DRAFT_LINE_SOURCE,
    DRAFT_POINTER_LINE_SOURCE,
    DRAFT_HANDLES_SOURCE,
  ];

  for (const sourceId of sources) {
    if (map.getSource(sourceId)) {
      continue;
    }

    map.addSource(sourceId, {
      type: "geojson",
      data: emptyFeatureCollection(),
    });
  }
}

function ensureDraftLayers(
  map: maplibregl.Map,
  color: string
) {
  ensureDraftSources(map);

  if (
    !map.getLayer(
      DRAFT_FILL_LAYER
    )
  ) {
    map.addLayer({
      id: DRAFT_FILL_LAYER,
      type: "fill",
      source:
        DRAFT_POLYGON_SOURCE,

      paint: {
        "fill-color": color,
        "fill-opacity": 0.24,
      },
    });
  }

  if (
    !map.getLayer(
      DRAFT_LINE_LAYER
    )
  ) {
    map.addLayer({
      id: DRAFT_LINE_LAYER,
      type: "line",
      source:
        DRAFT_LINE_SOURCE,

      paint: {
        "line-color": color,
        "line-width": 3,
      },
    });
  }

  if (
    !map.getLayer(
      DRAFT_POINTER_LINE_LAYER
    )
  ) {
    map.addLayer({
      id:
        DRAFT_POINTER_LINE_LAYER,

      type: "line",

      source:
        DRAFT_POINTER_LINE_SOURCE,

      paint: {
        "line-color": color,
        "line-width": 2,

        "line-dasharray": [
          1.2,
          1.2,
        ],
      },
    });
  }

  if (
    !map.getLayer(
      DRAFT_MIDPOINT_LAYER
    )
  ) {
    map.addLayer({
      id:
        DRAFT_MIDPOINT_LAYER,

      type: "circle",

      source:
        DRAFT_HANDLES_SOURCE,

      filter: [
        "==",
        ["get", "kind"],
        "midpoint",
      ],

      paint: {
        "circle-radius": 5,

        "circle-color":
          "#38bdf8",

        "circle-stroke-width": 2,

        "circle-stroke-color":
          "#ffffff",
      },
    });
  }

  if (
    !map.getLayer(
      DRAFT_VERTEX_LAYER
    )
  ) {
    map.addLayer({
      id:
        DRAFT_VERTEX_LAYER,

      type: "circle",

      source:
        DRAFT_HANDLES_SOURCE,

      filter: [
        "all",

        [
          "==",
          ["get", "kind"],
          "vertex",
        ],

        [
          "!=",
          ["get", "isFirst"],
          true,
        ],
      ],

      paint: {
        "circle-radius": 7,

        "circle-color":
          "#ffffff",

        "circle-stroke-width":
          2.5,

        "circle-stroke-color":
          "#111827",
      },
    });
  }

  if (
    !map.getLayer(
      DRAFT_FIRST_VERTEX_LAYER
    )
  ) {
    map.addLayer({
      id:
        DRAFT_FIRST_VERTEX_LAYER,

      type: "circle",

      source:
        DRAFT_HANDLES_SOURCE,

      filter: [
        "all",

        [
          "==",
          ["get", "kind"],
          "vertex",
        ],

        [
          "==",
          ["get", "isFirst"],
          true,
        ],
      ],

      paint: {
        "circle-radius": 9,

        "circle-color":
          "#22c55e",

        "circle-stroke-width": 3,

        "circle-stroke-color":
          "#ffffff",
      },
    });
  }
}

function clearDraftData(
  map: maplibregl.Map
) {
  getGeoJsonSource(
    map,
    DRAFT_POLYGON_SOURCE
  )?.setData(
    emptyFeatureCollection()
  );

  getGeoJsonSource(
    map,
    DRAFT_LINE_SOURCE
  )?.setData(
    emptyFeatureCollection()
  );

  getGeoJsonSource(
    map,
    DRAFT_POINTER_LINE_SOURCE
  )?.setData(
    emptyFeatureCollection()
  );

  getGeoJsonSource(
    map,
    DRAFT_HANDLES_SOURCE
  )?.setData(
    emptyFeatureCollection()
  );
}

function updateDraftSources(
  map: maplibregl.Map
) {
  const state =
    useZoneEditorStore.getState();

  if (state.mode === "idle") {
    clearDraftData(map);
    return;
  }

  getGeoJsonSource(
    map,
    DRAFT_POLYGON_SOURCE
  )?.setData(
    buildDraftPolygonFeatureCollection(
      state.points,
      state.isClosed
    )
  );

  getGeoJsonSource(
    map,
    DRAFT_LINE_SOURCE
  )?.setData(
    buildDraftLineFeatureCollection(
      state.points,
      state.isClosed
    )
  );

  getGeoJsonSource(
    map,
    DRAFT_POINTER_LINE_SOURCE
  )?.setData(
    buildPointerLineFeatureCollection(
      state.points,
      state.pointerLngLat,
      state.isClosed
    )
  );

  getGeoJsonSource(
    map,
    DRAFT_HANDLES_SOURCE
  )?.setData(
    state.mode === "drawing"
      ? buildDraftHandlesFeatureCollection(
          map,
          state.points,
          state.isClosed
        )
      : emptyFeatureCollection()
  );

  if (
    map.getLayer(
      DRAFT_FILL_LAYER
    )
  ) {
    map.setPaintProperty(
      DRAFT_FILL_LAYER,
      "fill-color",
      state.color
    );
  }

  if (
    map.getLayer(
      DRAFT_LINE_LAYER
    )
  ) {
    map.setPaintProperty(
      DRAFT_LINE_LAYER,
      "line-color",
      state.color
    );
  }

  if (
    map.getLayer(
      DRAFT_POINTER_LINE_LAYER
    )
  ) {
    map.setPaintProperty(
      DRAFT_POINTER_LINE_LAYER,
      "line-color",
      state.color
    );
  }
}

export function ZonePolygonEditor({
  map,
}: ZonePolygonEditorProps) {
  const mode =
    useZoneEditorStore(
      (state) => state.mode
    );

  const points =
    useZoneEditorStore(
      (state) => state.points
    );

  const isClosed =
    useZoneEditorStore(
      (state) => state.isClosed
    );

  const pointerLngLat =
    useZoneEditorStore(
      (state) =>
        state.pointerLngLat
    );

  const color =
    useZoneEditorStore(
      (state) => state.color
    );

  const draggingRef =
    useRef<DragState>(null);

  const suppressNextClickRef =
    useRef(false);

  useEffect(() => {
    ensureDraftLayers(
      map,
      color
    );

    updateDraftSources(map);

    return () => {
      const layers = [
        DRAFT_FIRST_VERTEX_LAYER,
        DRAFT_VERTEX_LAYER,
        DRAFT_MIDPOINT_LAYER,
        DRAFT_POINTER_LINE_LAYER,
        DRAFT_LINE_LAYER,
        DRAFT_FILL_LAYER,
      ];

      for (
        const layerId of layers
      ) {
        if (
          map.getLayer(layerId)
        ) {
          map.removeLayer(layerId);
        }
      }

      const sources = [
        DRAFT_HANDLES_SOURCE,
        DRAFT_POINTER_LINE_SOURCE,
        DRAFT_LINE_SOURCE,
        DRAFT_POLYGON_SOURCE,
      ];

      for (
        const sourceId of sources
      ) {
        if (
          map.getSource(sourceId)
        ) {
          map.removeSource(
            sourceId
          );
        }
      }
    };
  }, [map]);

  useEffect(() => {
    if (
      !map.getSource(
        DRAFT_POLYGON_SOURCE
      )
    ) {
      return;
    }

    updateDraftSources(map);
  }, [
    map,
    mode,
    points,
    isClosed,
    pointerLngLat,
    color,
  ]);

  /*
   * Midpoints are calculated in projected screen coordinates.
   * Recalculate them when the map moves or zooms.
   */
  useEffect(() => {
    const refresh = () => {
      updateDraftSources(map);
    };

    map.on("move", refresh);
    map.on("zoom", refresh);

    return () => {
      map.off("move", refresh);
      map.off("zoom", refresh);
    };
  }, [map]);

  useEffect(() => {
    if (mode !== "drawing") {
      return;
    }

    // const store =
    //   useZoneEditorStore.getState();

    function onMapClick(
      event: maplibregl.MapMouseEvent
    ) {
      if (
        suppressNextClickRef.current
      ) {
        suppressNextClickRef.current =
          false;

        return;
      }

      const point: LngLat = [
        event.lngLat.lng,
        event.lngLat.lat,
      ];

      const state =
        useZoneEditorStore.getState();

      if (state.isClosed) {
        return;
      }

      if (
        state.points.length >= 3 &&
        isNearFirstPoint(
          map,
          point,
          state.points[0]
        )
      ) {
        state.closePolygon();
        return;
      }

      state.addPoint(point);
    }

    function onHandleMouseDown(
      event:
        maplibregl.MapLayerMouseEvent
    ) {
      const feature =
        event.features?.[0];

      if (!feature) {
        return;
      }

      const properties =
        feature.properties as Record<
          string,
          unknown
        >;

      const kind =
        properties.kind;

      const isFirst =
        properties.isFirst === true;

      const state =
        useZoneEditorStore.getState();

      /*
       * While open, clicking the first vertex should be handled
       * by the normal map-click closing logic.
       */
      if (
        kind === "vertex" &&
        isFirst &&
        !state.isClosed &&
        state.points.length >= 3
      ) {
        return;
      }

      event.preventDefault();

      const point: LngLat = [
        event.lngLat.lng,
        event.lngLat.lat,
      ];

      suppressNextClickRef.current =
        true;

      map.dragPan.disable();

      map.getCanvas().style.cursor =
        "grabbing";

      if (kind === "vertex") {
        const index = Number(
          properties.index
        );

        if (
          !Number.isInteger(index)
        ) {
          return;
        }

        draggingRef.current = {
          index,
        };

        return;
      }

      if (
        kind === "midpoint"
      ) {
        const insertAfter =
          Number(
            properties.insertAfter
          );

        if (
          !Number.isInteger(
            insertAfter
          )
        ) {
          return;
        }

        const insertedIndex =
          state.insertPointAfter(
            insertAfter,
            point
          );

        if (insertedIndex < 0) {
          return;
        }

        draggingRef.current = {
          index: insertedIndex,
        };
      }
    }

    function onMouseMove(
      event:
        maplibregl.MapMouseEvent
    ) {
      const point: LngLat = [
        event.lngLat.lng,
        event.lngLat.lat,
      ];

      if (
        draggingRef.current
      ) {
        useZoneEditorStore
          .getState()
          .movePoint(
            draggingRef.current
              .index,
            point
          );

        return;
      }

      const state =
        useZoneEditorStore.getState();

      if (
        state.mode ===
          "drawing" &&
        !state.isClosed &&
        state.points.length > 0
      ) {
        state.setPointerLngLat(
          point
        );
      }
    }

    function finishDragging() {
      if (
        !draggingRef.current
      ) {
        return;
      }

      draggingRef.current =
        null;

      map.dragPan.enable();

      map.getCanvas().style.cursor =
        "";

      window.setTimeout(() => {
        suppressNextClickRef.current =
          false;
      }, 0);
    }

    function onMouseEnterHandle() {
      map.getCanvas().style.cursor =
        "grab";
    }

    function onMouseLeaveHandle() {
      if (
        !draggingRef.current
      ) {
        map.getCanvas().style.cursor =
          "";
      }
    }

    map.on(
      "click",
      onMapClick
    );

    map.on(
      "mousedown",
      DRAFT_VERTEX_LAYER,
      onHandleMouseDown
    );

    map.on(
      "mousedown",
      DRAFT_FIRST_VERTEX_LAYER,
      onHandleMouseDown
    );

    map.on(
      "mousedown",
      DRAFT_MIDPOINT_LAYER,
      onHandleMouseDown
    );

    map.on(
      "mousemove",
      onMouseMove
    );

    map.on(
      "mouseup",
      finishDragging
    );

    map.on(
      "mouseenter",
      DRAFT_VERTEX_LAYER,
      onMouseEnterHandle
    );

    map.on(
      "mouseenter",
      DRAFT_FIRST_VERTEX_LAYER,
      onMouseEnterHandle
    );

    map.on(
      "mouseenter",
      DRAFT_MIDPOINT_LAYER,
      onMouseEnterHandle
    );

    map.on(
      "mouseleave",
      DRAFT_VERTEX_LAYER,
      onMouseLeaveHandle
    );

    map.on(
      "mouseleave",
      DRAFT_FIRST_VERTEX_LAYER,
      onMouseLeaveHandle
    );

    map.on(
      "mouseleave",
      DRAFT_MIDPOINT_LAYER,
      onMouseLeaveHandle
    );

    return () => {
      map.off(
        "click",
        onMapClick
      );

      map.off(
        "mousedown",
        DRAFT_VERTEX_LAYER,
        onHandleMouseDown
      );

      map.off(
        "mousedown",
        DRAFT_FIRST_VERTEX_LAYER,
        onHandleMouseDown
      );

      map.off(
        "mousedown",
        DRAFT_MIDPOINT_LAYER,
        onHandleMouseDown
      );

      map.off(
        "mousemove",
        onMouseMove
      );

      map.off(
        "mouseup",
        finishDragging
      );

      map.off(
        "mouseenter",
        DRAFT_VERTEX_LAYER,
        onMouseEnterHandle
      );

      map.off(
        "mouseenter",
        DRAFT_FIRST_VERTEX_LAYER,
        onMouseEnterHandle
      );

      map.off(
        "mouseenter",
        DRAFT_MIDPOINT_LAYER,
        onMouseEnterHandle
      );

      map.off(
        "mouseleave",
        DRAFT_VERTEX_LAYER,
        onMouseLeaveHandle
      );

      map.off(
        "mouseleave",
        DRAFT_FIRST_VERTEX_LAYER,
        onMouseLeaveHandle
      );

      map.off(
        "mouseleave",
        DRAFT_MIDPOINT_LAYER,
        onMouseLeaveHandle
      );

      draggingRef.current =
        null;

      map.dragPan.enable();

      map.getCanvas().style.cursor =
        "";
    };
  }, [map, mode]);

  return null;
}