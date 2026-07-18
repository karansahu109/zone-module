// src/features/zones/zoneEditorStore.ts

import { create } from "zustand";

import type {
  GeoJSONPolygon,
  LngLat,
  ZoneGeometry,
} from "../../types/geo";

import { pointsToPolygon } from "./geojson";

import type {
  SavedZone,
  ZoneEditorMode,
} from "./zoneTypes";

type ZoneEditorState = {
  mode: ZoneEditorMode;

  editingZoneId: string | null;

  points: LngLat[];
  isClosed: boolean;

  pointerLngLat: LngLat | null;

  name: string;
  description: string;
  color: string;

  draftPolygon: GeoJSONPolygon | null;

  submitError: string | null;

  startDrawing: () => void;

  startEditing: (
    zone: SavedZone
  ) => boolean;

  cancelDrawing: () => void;

  addPoint: (
    point: LngLat
  ) => void;

  movePoint: (
    index: number,
    point: LngLat
  ) => void;

  insertPointAfter: (
    insertAfter: number,
    point: LngLat
  ) => number;

  undoPoint: () => void;

  setPointerLngLat: (
    point: LngLat | null
  ) => void;

  closePolygon: () => void;

  setName: (
    name: string
  ) => void;

  setDescription: (
    description: string
  ) => void;

  setColor: (
    color: string
  ) => void;

  finishDrawing: () => boolean;

  backToDrawing: () => void;

  beginSaving: () => void;

  failSaving: (
    message: string
  ) => void;

  completeSaving: () => void;
};

function createInitialDraft() {
  return {
    editingZoneId:
      null as string | null,

    points: [] as LngLat[],

    isClosed: false,

    pointerLngLat:
      null as LngLat | null,

    name: "",
    description: "",
    color: "#facc15",

    draftPolygon:
      null as GeoJSONPolygon | null,

    submitError:
      null as string | null,
  };
}

function coordinatesMatch(
  first: LngLat,
  second: LngLat
): boolean {
  const tolerance = 1e-12;

  return (
    Math.abs(
      first[0] - second[0]
    ) <= tolerance &&
    Math.abs(
      first[1] - second[1]
    ) <= tolerance
  );
}

function geometryToEditorPoints(
  boundary: ZoneGeometry
): LngLat[] | null {
  let ring: LngLat[] | undefined;

  if (boundary.type === "Polygon") {
    ring = boundary.coordinates[0];
  } else {
    /*
     * The current editor edits one continuous polygon.
     * A true multi-part zone cannot safely be represented
     * as one editor point array.
     */
    if (
      boundary.coordinates.length !== 1
    ) {
      return null;
    }

    ring =
      boundary.coordinates[0]?.[0];
  }

  if (!ring || ring.length < 4) {
    return null;
  }

  const points = ring.map(
    ([lng, lat]) =>
      [lng, lat] as LngLat
  );

  const firstPoint = points[0];

  const lastPoint =
    points[points.length - 1];

  /*
   * GeoJSON rings duplicate the first coordinate at the end.
   * The editor stores only unique editable vertices.
   */
  if (
    firstPoint &&
    lastPoint &&
    coordinatesMatch(
      firstPoint,
      lastPoint
    )
  ) {
    points.pop();
  }

  return points.length >= 3
    ? points
    : null;
}

export const useZoneEditorStore =
  create<ZoneEditorState>((set, get) => ({
    mode: "idle",

    ...createInitialDraft(),

    startDrawing: () => {
      set({
        mode: "drawing",
        ...createInitialDraft(),
      });
    },

    startEditing: (zone) => {
      const points =
        geometryToEditorPoints(
          zone.boundary
        );

      if (!points) {
        return false;
      }

      set({
        mode: "drawing",

        editingZoneId:
          zone.id,

        points,

        isClosed: true,

        pointerLngLat: null,

        name: zone.name,

        description:
          zone.description,

        color: zone.color,

        draftPolygon: null,

        submitError: null,
      });

      return true;
    },

    cancelDrawing: () => {
      set({
        mode: "idle",
        ...createInitialDraft(),
      });
    },

    addPoint: (point) => {
      const state = get();

      if (
        state.mode !== "drawing" ||
        state.isClosed
      ) {
        return;
      }

      set({
        points: [
          ...state.points,
          point,
        ],

        draftPolygon: null,
        submitError: null,
      });
    },

    movePoint: (
      index,
      point
    ) => {
      const state = get();

      if (
        state.mode !== "drawing" ||
        index < 0 ||
        index >= state.points.length
      ) {
        return;
      }

      const points = [
        ...state.points,
      ];

      points[index] = point;

      set({
        points,
        draftPolygon: null,
        submitError: null,
      });
    },

    insertPointAfter: (
      insertAfter,
      point
    ) => {
      const state = get();

      if (
        state.mode !== "drawing" ||
        insertAfter < 0 ||
        insertAfter >=
          state.points.length
      ) {
        return -1;
      }

      const insertedIndex =
        insertAfter + 1;

      const points = [
        ...state.points,
      ];

      points.splice(
        insertedIndex,
        0,
        point
      );

      set({
        points,
        draftPolygon: null,
        submitError: null,
      });

      return insertedIndex;
    },

    undoPoint: () => {
      const state = get();

      if (
        state.mode !== "drawing"
      ) {
        return;
      }

      if (state.isClosed) {
        set({
          isClosed: false,

          pointerLngLat: null,
          draftPolygon: null,
          submitError: null,
        });

        return;
      }

      if (
        state.points.length === 0
      ) {
        return;
      }

      set({
        points:
          state.points.slice(
            0,
            -1
          ),

        pointerLngLat: null,
        draftPolygon: null,
        submitError: null,
      });
    },

    setPointerLngLat: (
      pointerLngLat
    ) => {
      const state = get();

      if (
        state.mode !== "drawing" ||
        state.isClosed
      ) {
        return;
      }

      set({
        pointerLngLat,
      });
    },

    closePolygon: () => {
      const state = get();

      if (
        state.mode !== "drawing" ||
        state.points.length < 3
      ) {
        return;
      }

      set({
        isClosed: true,

        pointerLngLat: null,
        draftPolygon: null,
        submitError: null,
      });
    },

    setName: (name) => {
      set({
        name,
        submitError: null,
      });
    },

    setDescription: (
      description
    ) => {
      set({
        description,
        submitError: null,
      });
    },

    setColor: (color) => {
      set({
        color,
        submitError: null,
      });
    },

    finishDrawing: () => {
      const state = get();

      if (
        !state.isClosed ||
        state.points.length < 3
      ) {
        return false;
      }

      const draftPolygon =
        pointsToPolygon(
          state.points
        );

      set({
        mode: "form",

        draftPolygon,

        pointerLngLat: null,
        submitError: null,
      });

      return true;
    },

    backToDrawing: () => {
      const state = get();

      if (
        state.mode !== "form" &&
        state.mode !== "saving"
      ) {
        return;
      }

      set({
        mode: "drawing",

        draftPolygon: null,
        pointerLngLat: null,
        submitError: null,
      });
    },

    beginSaving: () => {
      const state = get();

      if (
        state.mode !== "form"
      ) {
        return;
      }

      set({
        mode: "saving",
        submitError: null,
      });
    },

    failSaving: (
      submitError
    ) => {
      set({
        mode: "form",
        submitError,
      });
    },

    completeSaving: () => {
      set({
        mode: "idle",
        ...createInitialDraft(),
      });
    },
  }));