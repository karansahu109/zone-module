// src/features/project/projectStore.ts

import { create } from "zustand";

import type {
  ActiveProject,
  SelectedUniversity,
} from "./projectTypes";

type ProjectStoreState = {
  selectedUniversity:
    | SelectedUniversity
    | null;

  activeProject:
    | ActiveProject
    | null;

  selectUniversity: (
    university: SelectedUniversity
  ) => void;

  clearSelectedUniversity: () => void;

  setActiveProject: (
    project: ActiveProject
  ) => void;

  clearActiveProject: () => void;

  resetProjectWorkflow: () => void;
};

export const useProjectStore =
  create<ProjectStoreState>((set) => ({
    selectedUniversity: null,
    activeProject: null,

    selectUniversity: (
      selectedUniversity
    ) => {
      set({
        selectedUniversity,
        activeProject: null,
      });
    },

    clearSelectedUniversity: () => {
      set({
        selectedUniversity: null,
      });
    },

    setActiveProject: (
      activeProject
    ) => {
      set({
        activeProject,
        selectedUniversity: null,
      });
    },

    clearActiveProject: () => {
      set({
        activeProject: null,
      });
    },

    resetProjectWorkflow: () => {
      set({
        selectedUniversity: null,
        activeProject: null,
      });
    },
  }));