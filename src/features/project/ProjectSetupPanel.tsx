// src/features/project/ProjectSetupPanel.tsx

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  createProject,
} from "./projectApi";

import {
  useProjectStore,
} from "./projectStore";

import {
  searchUniversities,
} from "./universitySearch";

import type {
  UniversitySearchResult,
} from "./projectTypes";

import {
  useZoneEditorStore,
} from "../zones/zoneEditorStore";

import {
  useProjectZonesStore,
} from "../zones/projectZonesStore";

function getErrorMessage(
  error: unknown
): string {
  if (error instanceof Error) {
    return error.message;
  }

  return "Something went wrong";
}

export function ProjectSetupPanel() {
  const selectedUniversity =
    useProjectStore(
      (state) =>
        state.selectedUniversity
    );

  const activeProject =
    useProjectStore(
      (state) =>
        state.activeProject
    );

  const selectUniversity =
    useProjectStore(
      (state) =>
        state.selectUniversity
    );

  const clearSelectedUniversity =
    useProjectStore(
      (state) =>
        state.clearSelectedUniversity
    );

  const setActiveProject =
    useProjectStore(
      (state) =>
        state.setActiveProject
    );

  const resetProjectWorkflow =
    useProjectStore(
      (state) =>
        state.resetProjectWorkflow
    );

  const [query, setQuery] =
    useState("");

  const [
    projectName,
    setProjectName,
  ] = useState("");

  const [
    results,
    setResults,
  ] = useState<
    UniversitySearchResult[]
  >([]);

  const [
    searchLoading,
    setSearchLoading,
  ] = useState(false);

  const [
    createLoading,
    setCreateLoading,
  ] = useState(false);

  const [
    searchError,
    setSearchError,
  ] = useState<string | null>(
    null
  );

  const [
    createError,
    setCreateError,
  ] = useState<string | null>(
    null
  );

  useEffect(() => {
    if (activeProject) {
      return;
    }

    const trimmedQuery =
      query.trim();

    if (
      trimmedQuery.length < 2 ||
      selectedUniversity
    ) {
      setResults([]);
      setSearchLoading(false);
      setSearchError(null);

      return;
    }

    const controller =
      new AbortController();

    const timeoutId =
      window.setTimeout(() => {
        async function runSearch() {
          setSearchLoading(true);
          setSearchError(null);

          try {
            const nextResults =
              await searchUniversities(
                trimmedQuery,
                controller.signal
              );

            setResults(nextResults);
          } catch (error) {
            const errorName =
              error &&
              typeof error ===
                "object" &&
              "name" in error
                ? String(
                    error.name
                  )
                : "";

            if (
              errorName ===
              "AbortError"
            ) {
              return;
            }

            console.error(
              "University search failed:",
              error
            );

            setResults([]);

            setSearchError(
              getErrorMessage(error)
            );
          } finally {
            if (
              !controller
                .signal
                .aborted
            ) {
              setSearchLoading(
                false
              );
            }
          }
        }

        void runSearch();
      }, 350);

    return () => {
      window.clearTimeout(
        timeoutId
      );

      controller.abort();
    };
  }, [
    query,
    selectedUniversity,
    activeProject,
  ]);

  const canCreateProject =
    useMemo(() => {
      return (
        selectedUniversity !==
          null &&
        projectName.trim()
          .length >= 3 &&
        !createLoading
      );
    }, [
      selectedUniversity,
      projectName,
      createLoading,
    ]);
  
  function createSubmissionNumber(): number {
  const values =
    new Uint32Array(1);

  crypto.getRandomValues(values);

  const value =
    values[0] ?? 0;

  return (
    100000 +
    (value % 900000)
  );
}

  function handleSelectUniversity(
    university:
      UniversitySearchResult
  ) {
    selectUniversity(
      university
    );

    setQuery(
      university.name
    );
    const submissionNumber =
  createSubmissionNumber();

    setProjectName(
      `${university.name} #${submissionNumber}`
    );

    setResults([]);
    setSearchError(null);
    setCreateError(null);
  }

  function handleChangeUniversity() {
    clearSelectedUniversity();

    setQuery("");
    setProjectName("");
    setResults([]);

    setSearchError(null);
    setCreateError(null);
  }

  async function handleCreateProject() {
    if (
      !selectedUniversity ||
      !canCreateProject
    ) {
      return;
    }

    setCreateLoading(true);
    setCreateError(null);

    try {
      const project =
        await createProject({
          university:
            selectedUniversity,

          projectName:
            projectName.trim(),
        });

      setActiveProject(
        project
      );
    } catch (error) {
      console.error(
        "Project creation failed:",
        error
      );

      setCreateError(
        getErrorMessage(error)
      );
    } finally {
      setCreateLoading(false);
    }
  }

  function handleStartAnotherProject() {
    useZoneEditorStore
      .getState()
      .cancelDrawing();

    useProjectZonesStore
      .getState()
      .clearZones();

    resetProjectWorkflow();

    setQuery("");
    setProjectName("");
    setResults([]);

    setSearchError(null);
    setCreateError(null);
  }

  if (activeProject) {
    return (
      <div className="project-pill">
        <div>
          <strong>
            {
              activeProject.projectName
            }
          </strong>

          <span>
            {
              activeProject.universityName
            }
          </span>
        </div>

        <button
          type="button"
          className="ghost-button"
          onClick={
            handleStartAnotherProject
          }
        >
          Change
        </button>
      </div>
    );
  }

  return (
    <aside className="project-panel">
      <div>
        <h1>
          University Zone
          Segmentation
        </h1>

        <p>
          Search for a university,
          select the campus and create zones.
        </p>
      </div>

      <label className="field">
        <span>
          Search university
        </span>

        <input
          value={query}
          placeholder="Search NIT Delhi, Delhi University..."
          disabled={
            selectedUniversity !==
            null
          }
          autoComplete="on"
          onChange={(event) => {
            setQuery(
              event.target.value
            );

            setSearchError(
              null
            );
          }}
        />
      </label>

      {!selectedUniversity &&
        searchLoading && (
          <div className="search-state">
            Searching universities…
          </div>
        )}

      {!selectedUniversity &&
        searchError && (
          <div className="error-state">
            {searchError}
          </div>
        )}

      {!selectedUniversity &&
        !searchLoading &&
        query.trim().length >= 2 &&
        !searchError &&
        results.length === 0 && (
          <div className="search-state">
            No matching universities
            found.
          </div>
        )}

      {!selectedUniversity &&
        results.length > 0 && (
          <div className="search-results">
            {results.map(
              (result) => (
                <button
                  key={
                    result.providerPlaceId
                  }
                  type="button"
                  className="search-result"
                  onClick={() => {
                    handleSelectUniversity(
                      result
                    );
                  }}
                >
                  <strong>
                    {result.name}
                  </strong>

                  <span>
                    {result.address}
                  </span>
                </button>
              )
            )}
          </div>
        )}

      {selectedUniversity && (
        <>
          <div className="selected-university-card">
            <span>
              Selected university
            </span>

            <strong>
              {
                selectedUniversity.name
              }
            </strong>

            <p>
              {
                selectedUniversity.address
              }
            </p>
          </div>

          <label className="field">
            <span>
              Project name
            </span>

            <input
              value={projectName}
              maxLength={120}
              placeholder="Campus Zone Segmentation"
              disabled={
                createLoading
              }
              onChange={(
                event
              ) => {
                setProjectName(
                  event.target
                    .value
                );

                setCreateError(
                  null
                );
              }}
            />
          </label>

          {createError && (
            <div className="error-state">
              {createError}
            </div>
          )}

          <div className="button-row">
            <button
              type="button"
              className="secondary-button"
              disabled={
                createLoading
              }
              onClick={
                handleChangeUniversity
              }
            >
              Change university
            </button>

            <button
              type="button"
              className="primary-button"
              disabled={
                !canCreateProject
              }
              onClick={() => {
                void handleCreateProject();
              }}
            >
              {createLoading
                ? "Creating…"
                : "Create Project"}
            </button>
          </div>
        </>
      )}
    </aside>
  );
}