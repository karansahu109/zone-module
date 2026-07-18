// src/features/zones/ZoneWorkspacePanel.tsx

import {
  useZoneEditorStore,
} from "./zoneEditorStore";

import {
  useProjectZonesStore,
} from "./projectZonesStore";

import {
  ZoneEditorPanel,
} from "./ZoneEditorPanel";

import {
  ZoneViewerPanel,
} from "./ZoneViewerPanel";

export function ZoneWorkspacePanel() {
  const editorMode =
    useZoneEditorStore(
      (state) => state.mode
    );

  const selectedZoneId =
    useProjectZonesStore(
      (state) =>
        state.selectedZoneId
    );

  if (
    editorMode === "idle" &&
    selectedZoneId
  ) {
    return <ZoneViewerPanel />;
  }

  return <ZoneEditorPanel />;
}