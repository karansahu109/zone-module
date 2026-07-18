// src/features/workspace/workspaceStore.ts

import {
  create,
} from "zustand";

export type WorkspaceMode =
  | "editor"
  | "community";

type WorkspaceState = {
  mode: WorkspaceMode;

  setMode: (
    mode: WorkspaceMode
  ) => void;
};

export const useWorkspaceStore =
  create<WorkspaceState>((set) => ({
    mode: "editor",

    setMode: (mode) => {
      set({ mode });
    },
  }));