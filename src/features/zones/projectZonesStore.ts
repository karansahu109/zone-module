// src/features/zones/projectZonesStore.ts

import { create } from "zustand";

import type { SavedZone } from "./zoneTypes";

type ProjectZonesState = {
  projectId: string | null;

  zones: SavedZone[];

  selectedZoneId: string | null;
  hoveredZoneId: string | null;

  loading: boolean;
  error: string | null;

  startLoading: (
    projectId: string
  ) => void;

  setZones: (
    projectId: string,
    zones: SavedZone[]
  ) => void;

  failLoading: (
    message: string
  ) => void;

  addZone: (
    zone: SavedZone
  ) => void;

  replaceZone: (
    zone: SavedZone
  ) => void;

  removeZone: (
    zoneId: string
  ) => void;

  selectZone: (
    zoneId: string | null
  ) => void;

  hoverZone: (
    zoneId: string | null
  ) => void;

  clearZones: () => void;
};

function sortZones(
  zones: SavedZone[]
): SavedZone[] {
  return [...zones].sort(
    (first, second) =>
      first.sortOrder -
      second.sortOrder
  );
}

export const useProjectZonesStore =
  create<ProjectZonesState>((set) => ({
    projectId: null,

    zones: [],

    selectedZoneId: null,
    hoveredZoneId: null,

    loading: false,
    error: null,

    startLoading: (projectId) => {
      set({
        projectId,
        zones: [],

        selectedZoneId: null,
        hoveredZoneId: null,

        loading: true,
        error: null,
      });
    },

    setZones: (
      projectId,
      zones
    ) => {
      set((state) => {
        const sortedZones =
          sortZones(zones);

        const selectedStillExists =
          state.selectedZoneId !== null &&
          sortedZones.some(
            (zone) =>
              zone.id ===
              state.selectedZoneId
          );

        const hoveredStillExists =
          state.hoveredZoneId !== null &&
          sortedZones.some(
            (zone) =>
              zone.id ===
              state.hoveredZoneId
          );

        return {
          projectId,
          zones: sortedZones,

          selectedZoneId:
            selectedStillExists
              ? state.selectedZoneId
              : null,

          hoveredZoneId:
            hoveredStillExists
              ? state.hoveredZoneId
              : null,

          loading: false,
          error: null,
        };
      });
    },

    failLoading: (error) => {
      set({
        loading: false,
        error,
      });
    },

    addZone: (zone) => {
      set((state) => ({
        zones: sortZones([
          ...state.zones,
          zone,
        ]),
      }));
    },

    replaceZone: (zone) => {
      set((state) => ({
        zones: sortZones(
          state.zones.map(
            (existingZone) =>
              existingZone.id ===
              zone.id
                ? zone
                : existingZone
          )
        ),
      }));
    },

    removeZone: (zoneId) => {
      set((state) => ({
        zones:
          state.zones.filter(
            (zone) =>
              zone.id !== zoneId
          ),

        selectedZoneId:
          state.selectedZoneId ===
          zoneId
            ? null
            : state.selectedZoneId,

        hoveredZoneId:
          state.hoveredZoneId ===
          zoneId
            ? null
            : state.hoveredZoneId,
      }));
    },

    selectZone: (
      selectedZoneId
    ) => {
      set({
        selectedZoneId,
        hoveredZoneId: null,
      });
    },

    hoverZone: (
      hoveredZoneId
    ) => {
      set({
        hoveredZoneId,
      });
    },

    clearZones: () => {
      set({
        projectId: null,
        zones: [],

        selectedZoneId: null,
        hoveredZoneId: null,

        loading: false,
        error: null,
      });
    },
  }));