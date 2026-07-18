// src/features/zones/ZoneViewerPanel.tsx

import {
  useMemo,
  useState,
} from "react";

import {
  useProjectStore,
} from "../project/projectStore";

import {
  deleteZone,
} from "./zoneApi";

import {
  useProjectZonesStore,
} from "./projectZonesStore";

import {
  useZoneEditorStore,
} from "./zoneEditorStore";

import type {
  ZoneGeometry,
} from "../../types/geo";

import type {
  SavedZone,
} from "./zoneTypes";

function countVertices(
  boundary: ZoneGeometry
): number {
  if (
    boundary.type === "Polygon"
  ) {
    const ring =
      boundary.coordinates[0];

    return ring
      ? Math.max(
          0,
          ring.length - 1
        )
      : 0;
  }

  return boundary.coordinates.reduce(
    (total, polygon) => {
      const ring = polygon[0];

      return (
        total +
        (
          ring
            ? Math.max(
                0,
                ring.length - 1
              )
            : 0
        )
      );
    },
    0
  );
}

function getErrorMessage(
  error: unknown
): string {
  return error instanceof Error
    ? error.message
    : "The operation failed";
}

export function ZoneViewerPanel() {
  /*
   * All React hooks must remain above the conditional return.
   */

  const activeProject =
    useProjectStore(
      (state) =>
        state.activeProject
    );

  const zones =
    useProjectZonesStore(
      (state) => state.zones
    );

  const selectedZoneId =
    useProjectZonesStore(
      (state) =>
        state.selectedZoneId
    );

  const selectZone =
    useProjectZonesStore(
      (state) =>
        state.selectZone
    );

  const removeZone =
    useProjectZonesStore(
      (state) =>
        state.removeZone
    );

  const startEditing =
    useZoneEditorStore(
      (state) =>
        state.startEditing
    );

  const [
    deleting,
    setDeleting,
  ] = useState(false);

  const [
    actionError,
    setActionError,
  ] = useState<string | null>(
    null
  );

  const selectedZone =
    useMemo(
      () =>
        zones.find(
          (candidateZone) =>
            candidateZone.id ===
            selectedZoneId
        ) ?? null,
      [
        zones,
        selectedZoneId,
      ]
    );

  /*
   * The guard must appear before handleEdit and handleDelete.
   */
  if (
    activeProject === null ||
    selectedZone === null
  ) {
    return null;
  }

  /*
   * This assignment occurs after the null guard.
   * Therefore `zone` has the fixed type SavedZone, not
   * SavedZone | null.
   */
  const zone: SavedZone =
    selectedZone;

  const isDraft =
    activeProject.status ===
    "draft";

  function handleEdit() {
    setActionError(null);

    const started =
      startEditing(zone);

    if (!started) {
      setActionError(
        "This zone contains multiple separate polygons and cannot be edited with the current single-polygon editor."
      );

      return;
    }

    selectZone(null);
  }

  async function handleDelete() {
    if (
      !isDraft ||
      deleting
    ) {
      return;
    }

    const confirmed =
      window.confirm(
        `Delete "${zone.name}"? This cannot be undone.`
      );

    if (!confirmed) {
      return;
    }

    setDeleting(true);
    setActionError(null);

    try {
      await deleteZone(
        zone.id
      );

      removeZone(
        zone.id
      );
    } catch (error) {
      console.error(
        "Failed to delete zone:",
        error
      );

      setActionError(
        getErrorMessage(error)
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <aside className="zone-panel zone-viewer-panel">
      <div className="zone-viewer-header">
        <div>
          <span className="panel-eyebrow">
            Selected zone
          </span>

          <h2>
            {zone.name}
          </h2>
        </div>

        <button
          type="button"
          className="icon-button"
          aria-label="Close selected zone"
          onClick={() => {
            selectZone(null);
          }}
        >
          ×
        </button>
      </div>

      <div className="zone-viewer-color-row">
        <span
          className="zone-viewer-color"
          style={{
            backgroundColor:
              zone.color,
          }}
        />

        <span>
          {zone.color}
        </span>
      </div>

      <div className="zone-viewer-description">
        <span>Description</span>

        <p>
          {zone.description}
        </p>
      </div>

      <div className="zone-viewer-metadata">
        <div>
          <span>Vertices</span>

          <strong>
            {countVertices(
              zone.boundary
            )}
          </strong>
        </div>

        <div>
          <span>Order</span>

          <strong>
            {zone.sortOrder + 1}
          </strong>
        </div>

        <div>
          <span>Status</span>

          <strong>
            {activeProject.status}
          </strong>
        </div>
      </div>

      {actionError && (
        <div className="error-state">
          {actionError}
        </div>
      )}

      <div className="button-row">
        <button
          type="button"
          className="secondary-button"
          onClick={() => {
            selectZone(null);
          }}
        >
          Back
        </button>

        {isDraft && (
          <button
            type="button"
            className="secondary-button"
            disabled={deleting}
            onClick={handleEdit}
          >
            Edit Zone
          </button>
        )}

        {isDraft && (
          <button
            type="button"
            className="danger-button"
            disabled={deleting}
            onClick={() => {
              void handleDelete();
            }}
          >
            {deleting
              ? "Deleting…"
              : "Delete"}
          </button>
        )}
      </div>
    </aside>
  );
}