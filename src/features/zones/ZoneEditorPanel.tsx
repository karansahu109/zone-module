// src/features/zones/ZoneEditorPanel.tsx
import {
  ProjectSubmissionControl,
} from "../project/ProjectSubmissionControl";
import {
  createZone,
  updateZone,
} from "./zoneApi";

import {
  useProjectStore,
} from "../project/projectStore";

import {
  useZoneEditorStore,
} from "./zoneEditorStore";

import {
  useProjectZonesStore,
} from "./projectZonesStore";

import {
  ZoneList,
} from "./ZoneList";

export function ZoneEditorPanel() {
  const activeProject =
    useProjectStore(
      (state) =>
        state.activeProject
    );

  const mode =
    useZoneEditorStore(
      (state) => state.mode
    );

  const editingZoneId =
    useZoneEditorStore(
      (state) =>
        state.editingZoneId
    );

  const points =
    useZoneEditorStore(
      (state) => state.points
    );

  const isClosed =
    useZoneEditorStore(
      (state) =>
        state.isClosed
    );

  const name =
    useZoneEditorStore(
      (state) => state.name
    );

  const description =
    useZoneEditorStore(
      (state) =>
        state.description
    );

  const color =
    useZoneEditorStore(
      (state) => state.color
    );

  const draftPolygon =
    useZoneEditorStore(
      (state) =>
        state.draftPolygon
    );

  const submitError =
    useZoneEditorStore(
      (state) =>
        state.submitError
    );

  const startDrawing =
    useZoneEditorStore(
      (state) =>
        state.startDrawing
    );

  const cancelDrawing =
    useZoneEditorStore(
      (state) =>
        state.cancelDrawing
    );

  const undoPoint =
    useZoneEditorStore(
      (state) =>
        state.undoPoint
    );

  const finishDrawing =
    useZoneEditorStore(
      (state) =>
        state.finishDrawing
    );

  const backToDrawing =
    useZoneEditorStore(
      (state) =>
        state.backToDrawing
    );

  const setName =
    useZoneEditorStore(
      (state) => state.setName
    );

  const setDescription =
    useZoneEditorStore(
      (state) =>
        state.setDescription
    );

  const setColor =
    useZoneEditorStore(
      (state) =>
        state.setColor
    );

  const beginSaving =
    useZoneEditorStore(
      (state) =>
        state.beginSaving
    );

  const failSaving =
    useZoneEditorStore(
      (state) =>
        state.failSaving
    );

  const completeSaving =
    useZoneEditorStore(
      (state) =>
        state.completeSaving
    );

  const savedZones =
    useProjectZonesStore(
      (state) => state.zones
    );

  const addSavedZone =
    useProjectZonesStore(
      (state) => state.addZone
    );

  const replaceZone =
    useProjectZonesStore(
      (state) =>
        state.replaceZone
    );

  const selectZone =
    useProjectZonesStore(
      (state) =>
        state.selectZone
    );

  if (!activeProject) {
    return null;
  }

  const isEditing =
    editingZoneId !== null;

  const isSaving =
    mode === "saving";

  function handleStartDrawing() {
    selectZone(null);
    startDrawing();
  }

  function handleCancel() {
    const previousEditingZoneId =
      editingZoneId;

    cancelDrawing();

    if (
      previousEditingZoneId
    ) {
      selectZone(
        previousEditingZoneId
      );
    }
  }

  async function handleSaveZone() {
    if (
      !activeProject ||
      !draftPolygon
    ) {
      failSaving(
        "Complete the polygon before saving."
      );

      return;
    }

    const trimmedName =
      name.trim();

    const trimmedDescription =
      description.trim();

    if (
      trimmedName.length < 2
    ) {
      failSaving(
        "Zone name must contain at least 2 characters."
      );

      return;
    }

    if (
      trimmedDescription.length < 5
    ) {
      failSaving(
        "Zone description must contain at least 5 characters."
      );

      return;
    }

    beginSaving();

    try {
      if (editingZoneId) {
        const updatedZone =
          await updateZone({
            zoneId:
              editingZoneId,

            name:
              trimmedName,

            description:
              trimmedDescription,

            color,

            boundary:
              draftPolygon,
          });

        replaceZone(
          updatedZone
        );

        completeSaving();

        selectZone(
          updatedZone.id
        );

        return;
      }

      const nextSortOrder =
        savedZones.reduce(
          (
            highest,
            zone
          ) =>
            Math.max(
              highest,
              zone.sortOrder
            ),
          -1
        ) + 1;

      const createdZone =
        await createZone({
          projectId:
            activeProject.id,

          name:
            trimmedName,

          description:
            trimmedDescription,

          color,

          boundary:
            draftPolygon,

          sortOrder:
            nextSortOrder,
        });

      addSavedZone(
        createdZone
      );

      completeSaving();

      selectZone(
        createdZone.id
      );
    } catch (error) {
      console.error(
        isEditing
          ? "Failed to update zone:"
          : "Failed to create zone:",
        error
      );

      failSaving(
        error instanceof Error
          ? error.message
          : isEditing
            ? "Failed to update zone"
            : "Failed to create zone"
      );
    }
  }

  if (mode === "idle") {
    return (
      <aside className="zone-panel">
        <div>
          <span className="panel-eyebrow">
            Zone workspace
          </span>

          <h2>
            Campus Segmentation
          </h2>

          <p>
            Project:{" "}
            <strong>
              {
                activeProject.projectName
              }
            </strong>
          </p>
        </div>

        <ZoneList />

        <button
          type="button"
          className="primary-button"
          onClick={
            handleStartDrawing
          }
          disabled={
            activeProject.status !==
            "draft"
          }
        >
          Create Zone
        </button>
        <ProjectSubmissionControl />

        {activeProject.status !==
          "draft" && (
          <div className="panel-meta">
            This project is no longer
            editable.
          </div>
        )}
      </aside>
    );
  }

  if (mode === "drawing") {
    return (
      <aside className="zone-panel">
        <div>
          <span className="panel-eyebrow">
            {isEditing
              ? "Editing saved zone"
              : "Polygon editor"}
          </span>

          <h2>
            {isEditing
              ? "Edit Zone Shape"
              : "Drawing Zone"}
          </h2>

          {!isClosed ? (
            <p>
              Click the map to add
              points. Drag blue
              midpoints to split line
              segments. Click near the
              green first point to close
              the polygon.
            </p>
          ) : (
            <p>
              Drag white vertices to
              reshape the polygon or
              drag a blue midpoint to
              split an edge.
            </p>
          )}
        </div>

        <label className="field">
          <span>Zone color</span>

          <input
            type="color"
            value={color}
            onChange={(event) => {
              setColor(
                event.target.value
              );
            }}
          />
        </label>

        <div className="panel-meta">
          Points:{" "}
          <strong>
            {points.length}
          </strong>

          <br />

          Status:{" "}
          <strong>
            {isClosed
              ? "Closed polygon"
              : "Open boundary"}
          </strong>
        </div>

        <div className="button-row">
          <button
            type="button"
            className="secondary-button"
            disabled={
              points.length === 0 &&
              !isClosed
            }
            onClick={undoPoint}
          >
            Undo
          </button>

          <button
            type="button"
            className="danger-button"
            onClick={
              handleCancel
            }
          >
            Cancel
          </button>

          <button
            type="button"
            className="primary-button"
            disabled={
              !isClosed ||
              points.length < 3
            }
            onClick={
              finishDrawing
            }
          >
            Continue
          </button>
        </div>
      </aside>
    );
  }

  return (
    <aside className="zone-panel">
      <div>
        <span className="panel-eyebrow">
          {isEditing
            ? "Update saved zone"
            : "Zone details"}
        </span>

        <h2>
          {isEditing
            ? "Update Zone"
            : "Save Zone"}
        </h2>

        <p>
          {isEditing
            ? "Review the updated shape and contextual information before saving."
            : "Give the campus segment a relevant name and describe its local context."}
        </p>
      </div>

      <label className="field">
        <span>Zone name</span>

        <input
          value={name}
          placeholder="Academic Block"
          disabled={isSaving}
          maxLength={80}
          onChange={(event) => {
            setName(
              event.target.value
            );
          }}
        />
      </label>

      <label className="field">
        <span>Zone color</span>

        <input
          type="color"
          value={color}
          disabled={isSaving}
          onChange={(event) => {
            setColor(
              event.target.value
            );
          }}
        />
      </label>

      <label className="field">
        <span>
          Zone description
        </span>

        <textarea
          value={description}
          disabled={isSaving}
          maxLength={600}
          placeholder="Main teaching area containing classrooms, departments and laboratories."
          onChange={(event) => {
            setDescription(
              event.target.value
            );
          }}
        />
      </label>

      <div className="panel-meta">
        Polygon vertices:{" "}
        <strong>
          {points.length}
        </strong>
      </div>

      {submitError && (
        <div className="error-state">
          {submitError}
        </div>
      )}

      <div className="button-row">
        <button
          type="button"
          className="secondary-button"
          disabled={isSaving}
          onClick={
            backToDrawing
          }
        >
          Edit Shape
        </button>

        <button
          type="button"
          className="danger-button"
          disabled={isSaving}
          onClick={
            handleCancel
          }
        >
          Cancel
        </button>

        <button
          type="button"
          className="primary-button"
          disabled={
            isSaving ||
            !draftPolygon ||
            name.trim().length < 2 ||
            description.trim().length < 5
          }
          onClick={() => {
            void handleSaveZone();
          }}
        >
          {isSaving
            ? isEditing
              ? "Updating…"
              : "Saving…"
            : isEditing
              ? "Update Zone"
              : "Save Zone"}
        </button>
      </div>
    </aside>
  );
}