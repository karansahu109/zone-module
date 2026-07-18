// src/features/project/ProjectSubmissionControl.tsx

import {
  useState,
} from "react";

import {
  submitZoneProject,
} from "./projectApi";

import {
  useProjectStore,
} from "./projectStore";

import {
  useProjectZonesStore,
} from "../zones/projectZonesStore";

function getErrorMessage(
  error: unknown
): string {
  return error instanceof Error
    ? error.message
    : "Failed to submit project";
}

export function ProjectSubmissionControl() {
  const activeProject =
    useProjectStore(
      (state) =>
        state.activeProject
    );

  const setActiveProject =
    useProjectStore(
      (state) =>
        state.setActiveProject
    );

  const zones =
    useProjectZonesStore(
      (state) => state.zones
    );

  const [
    submitting,
    setSubmitting,
  ] = useState(false);

  const [
    error,
    setError,
  ] = useState<string | null>(
    null
  );

  if (!activeProject) {
    return null;
  }

  if (
    activeProject.status !==
    "draft"
  ) {
    return (
      <div className="submission-status-card">
        <strong>
          Project submitted
        </strong>

        <span>
          This segmentation is now
          visible in Community
          Submissions.
        </span>
      </div>
    );
  }

  async function handleSubmit() {
    if (
      !activeProject ||
      zones.length === 0 ||
      submitting
    ) {
      return;
    }

    const confirmed =
      window.confirm(
        "Submit this segmentation publicly? Zones cannot be edited after submission."
      );

    if (!confirmed) {
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const result =
        await submitZoneProject(
          activeProject.id
        );

      setActiveProject({
        ...activeProject,

        status:
          result.status,

        updatedAt:
          result.updatedAt,
      });
    } catch (submissionError) {
      console.error(
        "Project submission failed:",
        submissionError
      );

      setError(
        getErrorMessage(
          submissionError
        )
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="project-submission-control">
      <div>
        <strong>
          Ready to publish?
        </strong>

        <span>
          {zones.length} saved{" "}
          {zones.length === 1
            ? "zone"
            : "zones"}
        </span>
      </div>

      {error && (
        <div className="error-state">
          {error}
        </div>
      )}

      <button
        type="button"
        className="primary-button"
        disabled={
          submitting ||
          zones.length === 0
        }
        onClick={() => {
          void handleSubmit();
        }}
      >
        {submitting
          ? "Submitting…"
          : "Submit Project"}
      </button>
    </div>
  );
}