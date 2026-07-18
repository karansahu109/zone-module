// src/features/community/PublicSubmissionsPanel.tsx

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  deleteZoneProject,
} from "../project/projectApi";

import {
  useProjectStore,
} from "../project/projectStore";

import {
  useProjectZonesStore,
} from "../zones/projectZonesStore";

import {
  getPublicSubmission,
  getPublicSubmissions,
  togglePublicSubmissionVote,
} from "./publicSubmissionsApi";

import {
  usePublicSubmissionsStore,
} from "./publicSubmissionsStore";

function getErrorMessage(
  error: unknown
): string {
  return error instanceof Error
    ? error.message
    : "The operation failed";
}

function formatDate(
  value: string | null
): string {
  if (!value) {
    return "Recently";
  }

  return new Intl.DateTimeFormat(
    "en-IN",
    {
      day: "numeric",
      month: "short",
      year: "numeric",
    }
  ).format(new Date(value));
}

export function PublicSubmissionsPanel() {
  const submissions =
    usePublicSubmissionsStore(
      (state) =>
        state.submissions
    );

  const selectedSubmission =
    usePublicSubmissionsStore(
      (state) =>
        state.selectedSubmission
    );

  const selectedZoneId =
    usePublicSubmissionsStore(
      (state) =>
        state.selectedZoneId
    );

  const listLoading =
    usePublicSubmissionsStore(
      (state) =>
        state.listLoading
    );

  const detailLoading =
    usePublicSubmissionsStore(
      (state) =>
        state.detailLoading
    );

  const error =
    usePublicSubmissionsStore(
      (state) =>
        state.error
    );

  const startListLoading =
    usePublicSubmissionsStore(
      (state) =>
        state.startListLoading
    );

  const setSubmissions =
    usePublicSubmissionsStore(
      (state) =>
        state.setSubmissions
    );

  const removeSubmission =
    usePublicSubmissionsStore(
      (state) =>
        state.removeSubmission
    );

  const startDetailLoading =
    usePublicSubmissionsStore(
      (state) =>
        state.startDetailLoading
    );

  const setSelectedSubmission =
    usePublicSubmissionsStore(
      (state) =>
        state.setSelectedSubmission
    );

  const clearSelectedSubmission =
    usePublicSubmissionsStore(
      (state) =>
        state.clearSelectedSubmission
    );

  const selectZone =
    usePublicSubmissionsStore(
      (state) =>
        state.selectZone
    );

  const hoverZone =
    usePublicSubmissionsStore(
      (state) =>
        state.hoverZone
    );

  const applyVoteResult =
    usePublicSubmissionsStore(
      (state) =>
        state.applyVoteResult
    );

  const fail =
    usePublicSubmissionsStore(
      (state) =>
        state.fail
    );

  /*
   * These are used to clear the owner's editing workspace
   * when the deleted public submission is also their active
   * project.
   */
  const activeProject =
    useProjectStore(
      (state) =>
        state.activeProject
    );

  const clearActiveProject =
    useProjectStore(
      (state) =>
        state.clearActiveProject
    );

  const clearProjectZones =
    useProjectZonesStore(
      (state) =>
        state.clearZones
    );

  const [
    voting,
    setVoting,
  ] = useState(false);

  const [
    deletingSubmission,
    setDeletingSubmission,
  ] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      startListLoading();

      try {
        const nextSubmissions =
          await getPublicSubmissions();

        if (!cancelled) {
          setSubmissions(
            nextSubmissions
          );
        }
      } catch (loadError) {
        if (!cancelled) {
          fail(
            getErrorMessage(
              loadError
            )
          );
        }
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [
    startListLoading,
    setSubmissions,
    fail,
  ]);

  const selectedZone =
    useMemo(() => {
      if (
        !selectedSubmission ||
        !selectedZoneId
      ) {
        return null;
      }

      return (
        selectedSubmission.zones.find(
          (zone) =>
            zone.id ===
            selectedZoneId
        ) ?? null
      );
    }, [
      selectedSubmission,
      selectedZoneId,
    ]);

  async function openSubmission(
    projectId: string
  ) {
    startDetailLoading();

    try {
      const detail =
        await getPublicSubmission(
          projectId
        );

      setSelectedSubmission(
        detail
      );
    } catch (openError) {
      fail(
        getErrorMessage(
          openError
        )
      );
    }
  }

  async function toggleVote() {
    const submission =
      selectedSubmission;

    if (
      !submission ||
      submission.isOwner ||
      voting
    ) {
      return;
    }

    setVoting(true);

    try {
      const result =
        await togglePublicSubmissionVote(
          submission.id
        );

      applyVoteResult(
        result
      );
    } catch (voteError) {
      fail(
        getErrorMessage(
          voteError
        )
      );
    } finally {
      setVoting(false);
    }
  }

  async function handleDeleteSubmission() {
    /*
     * Copy the current value into a stable constant so that
     * TypeScript knows it cannot change during the async flow.
     */
    const submission =
      selectedSubmission;

    if (
      !submission ||
      !submission.isOwner ||
      deletingSubmission
    ) {
      return;
    }

    const projectId =
      submission.id;

    const confirmed =
      window.confirm(
        `Delete "${submission.title}" permanently?\n\n` +
          "All zones and upvotes belonging to this submission " +
          "will also be deleted. This action cannot be undone."
      );

    if (!confirmed) {
      return;
    }

    setDeletingSubmission(true);

    try {
      await deleteZoneProject(
        projectId
      );

      /*
       * Remove the deleted submission from Community state.
       * This also clears its selected zones and university
       * highlight when it is currently open.
       */
      removeSubmission(
        projectId
      );

      /*
       * The same project may still be loaded under My Project.
       * Clear it so the deleted project does not remain visible
       * as stale frontend state.
       */
      if (
        activeProject?.id ===
        projectId
      ) {
        clearActiveProject();
        clearProjectZones();
      }
    } catch (deletionError) {
      console.error(
        "Failed to delete submission:",
        deletionError
      );

      fail(
        getErrorMessage(
          deletionError
        )
      );
    } finally {
      setDeletingSubmission(false);
    }
  }

  if (selectedSubmission) {
    return (
      <aside className="community-panel">
        <button
          type="button"
          className="community-back-button"
          disabled={
            deletingSubmission
          }
          onClick={
            clearSelectedSubmission
          }
        >
          ← Community submissions
        </button>

        <div>
          <span className="panel-eyebrow">
            {
              selectedSubmission
                .university.name
            }
          </span>

          <h2>
            {
              selectedSubmission.title
            }
          </h2>

          {selectedSubmission
            .description && (
            <p>
              {
                selectedSubmission
                  .description
              }
            </p>
          )}
        </div>

        <div className="submission-stats">
          <div>
            <strong>
              {
                selectedSubmission
                  .zoneCount
              }
            </strong>

            <span>Zones</span>
          </div>

          <div>
            <strong>
              {
                selectedSubmission
                  .voteCount
              }
            </strong>

            <span>Upvotes</span>
          </div>

          <div>
            <strong>
              {
                selectedSubmission
                  .version
              }
            </strong>

            <span>Version</span>
          </div>
        </div>

        {!selectedSubmission.isOwner ? (
          <button
            type="button"
            className={[
              "vote-button",

              selectedSubmission.hasVoted
                ? "voted"
                : "",
            ]
              .filter(Boolean)
              .join(" ")}
            disabled={voting}
            onClick={() => {
              void toggleVote();
            }}
          >
            {voting
              ? "Updating…"
              : selectedSubmission
                    .hasVoted
                ? `▲ Upvoted · ${selectedSubmission.voteCount}`
                : `△ Upvote · ${selectedSubmission.voteCount}`}
          </button>
        ) : (
          <div className="submission-owner-actions">
            <div className="submission-owner-note">
              This is your submission.
              You cannot upvote your own
              work.
            </div>

            <button
              type="button"
              className="danger-button"
              disabled={
                deletingSubmission
              }
              onClick={() => {
                void handleDeleteSubmission();
              }}
            >
              {deletingSubmission
                ? "Deleting Submission…"
                : "Delete Submission"}
            </button>
          </div>
        )}

        <div className="community-zone-list">
          <div className="zone-list-header">
            <span>
              Campus zones
            </span>

            <strong>
              {
                selectedSubmission
                  .zones.length
              }
            </strong>
          </div>

          {selectedSubmission.zones.map(
            (zone, index) => (
              <button
                key={zone.id}
                type="button"
                className={[
                  "zone-list-item",

                  selectedZoneId ===
                  zone.id
                    ? "selected"
                    : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                disabled={
                  deletingSubmission
                }
                onClick={() => {
                  selectZone(
                    zone.id
                  );
                }}
                onMouseEnter={() => {
                  hoverZone(
                    zone.id
                  );
                }}
                onMouseLeave={() => {
                  hoverZone(null);
                }}
              >
                <span
                  className="zone-color-dot"
                  style={{
                    backgroundColor:
                      zone.color,
                  }}
                />

                <span className="zone-list-item-content">
                  <strong>
                    {zone.name}
                  </strong>

                  <small>
                    Zone {index + 1}
                  </small>
                </span>
              </button>
            )
          )}
        </div>

        {selectedZone && (
          <div className="public-zone-details">
            <div>
              <span
                className="zone-viewer-color"
                style={{
                  backgroundColor:
                    selectedZone.color,
                }}
              />

              <strong>
                {
                  selectedZone.name
                }
              </strong>
            </div>

            <p>
              {
                selectedZone.description
              }
            </p>
          </div>
        )}

        {error && (
          <div className="error-state">
            {error}
          </div>
        )}
      </aside>
    );
  }

  return (
    <aside className="community-panel">
      <div>
        <span className="panel-eyebrow">
          Community
        </span>

        <h2>
          Public Submissions
        </h2>

        <p>
          Explore and upvote campus
          segmentations created by the
          community.
        </p>
      </div>

      {listLoading && (
        <div className="zone-list-state">
          Loading submissions…
        </div>
      )}

      {detailLoading && (
        <div className="zone-list-state">
          Opening submission…
        </div>
      )}

      {error && (
        <div className="error-state">
          {error}
        </div>
      )}

      {!listLoading &&
        submissions.length === 0 && (
          <div className="zone-list-state">
            No public submissions yet.
          </div>
        )}

      <div className="submission-list">
        {submissions.map(
          (submission) => (
            <button
              key={submission.id}
              type="button"
              className="submission-card"
              disabled={
                detailLoading
              }
              onClick={() => {
                void openSubmission(
                  submission.id
                );
              }}
            >
              <div className="submission-card-heading">
                <span>
                  {
                    submission
                      .university.name
                  }
                </span>

                <span className="submission-status">
                  {
                    submission.status
                  }
                </span>
              </div>

              <strong>
                {submission.title}
              </strong>

              {submission.description && (
                <p>
                  {
                    submission
                      .description
                  }
                </p>
              )}

              <div className="submission-card-footer">
                <span>
                  {
                    submission.zoneCount
                  }{" "}
                  zones
                </span>

                <span>
                  ▲{" "}
                  {
                    submission.voteCount
                  }
                </span>

                <span>
                  {formatDate(
                    submission
                      .submittedAt
                  )}
                </span>
              </div>
            </button>
          )
        )}
      </div>
    </aside>
  );
}