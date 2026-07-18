// src/features/workspace/WorkspaceModeSwitch.tsx

import {
  useWorkspaceStore,
} from "./workspaceStore";

export function WorkspaceModeSwitch() {
  const mode =
    useWorkspaceStore(
      (state) => state.mode
    );

  const setMode =
    useWorkspaceStore(
      (state) => state.setMode
    );

  return (
    <div className="workspace-mode-switch">
      <button
        type="button"
        className={
          mode === "editor"
            ? "active"
            : ""
        }
        onClick={() => {
          setMode("editor");
        }}
      >
        My Project
      </button>

      <button
        type="button"
        className={
          mode === "community"
            ? "active"
            : ""
        }
        onClick={() => {
          setMode("community");
        }}
      >
        Community
      </button>
    </div>
  );
}