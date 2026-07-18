// src/features/map/MapView.tsx

import {
  useEffect,
  useRef,
  useState,
} from "react";

import maplibregl from "maplibre-gl";

import "maplibre-gl/dist/maplibre-gl.css";

import {
  PublicSubmissionZonesLayer,
} from "../community/PublicSubmissionZonesLayer";

import {
  usePublicSubmissionsStore,
} from "../community/publicSubmissionsStore";

import {
  useProjectStore,
} from "../project/projectStore";

import {
  SavedZonesLayer,
} from "../zones/SavedZonesLayer";

import {
  getProjectZones,
} from "../zones/zoneApi";

import {
  useProjectZonesStore,
} from "../zones/projectZonesStore";

import {
  ZonePolygonEditor,
} from "../zones/ZonePolygonEditor";

import {
  useWorkspaceStore,
} from "../workspace/workspaceStore";

import {
  findUniversityPolygonId,
} from "./universityData";

import {
  addUniversityLayers,
  setSelectedUniversityPolygon,
  waitForUniversitySourceReady,
} from "./universityLayers";

export function MapView() {
  const workspaceMode =
    useWorkspaceStore(
      (state) => state.mode
    );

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

  const selectedSubmission =
    usePublicSubmissionsStore(
      (state) =>
        state.selectedSubmission
    );

  const startLoading =
    useProjectZonesStore(
      (state) =>
        state.startLoading
    );

  const setZones =
    useProjectZonesStore(
      (state) =>
        state.setZones
    );

  const failLoading =
    useProjectZonesStore(
      (state) =>
        state.failLoading
    );

  const clearZones =
    useProjectZonesStore(
      (state) =>
        state.clearZones
    );

  const mapContainerRef =
    useRef<HTMLDivElement | null>(
      null
    );

  const mapRef =
    useRef<maplibregl.Map | null>(
      null
    );

  const [
    mapInstance,
    setMapInstance,
  ] = useState<
    maplibregl.Map | null
  >(null);

  /*
   * The search selection is used before a project is created.
   * Once a project exists, activeProject supplies the same
   * university center.
   */
  const editorUniversity =
    selectedUniversity ??
    activeProject;

  const selectedCenterLng =
    workspaceMode ===
      "community"
      ? (
          selectedSubmission
            ?.university
            .centerLng ??
          null
        )
      : (
          editorUniversity
            ?.centerLng ??
          null
        );

  const selectedCenterLat =
    workspaceMode ===
      "community"
      ? (
          selectedSubmission
            ?.university
            .centerLat ??
          null
        )
      : (
          editorUniversity
            ?.centerLat ??
          null
        );

  /*
   * Create the MapLibre map exactly once.
   *
   * University layers are added before setMapInstance().
   * React zone layers therefore mount afterwards and remain
   * visually above the university fill.
   */
  useEffect(() => {
    if (
      !mapContainerRef.current ||
      mapRef.current
    ) {
      return;
    }

    const mapTilerKey =
      import.meta.env
        .VITE_MAPTILER_KEY;

    if (!mapTilerKey) {
      console.error(
        "Missing VITE_MAPTILER_KEY"
      );

      return;
    }

    const map =
      new maplibregl.Map({
        container:
          mapContainerRef.current,

        style:
          "https://api.maptiler.com/maps/streets-v2/style.json" +
          `?key=${mapTilerKey}`,

        center: [
          77.209,
          28.6139,
        ],

        zoom: 10,

        minZoom: 8,
        maxZoom: 20,

        pitch: 0,
        bearing: 0,
      });

    map.addControl(
      new maplibregl.NavigationControl(),
      "top-right"
    );

    mapRef.current =
      map;

    function handleMapLoad() {
      try {
        addUniversityLayers(
          map
        );

        /*
         * Zone layers mount only after university layers have
         * been inserted, preserving the correct layer order.
         */
        setMapInstance(
          map
        );
      } catch (error) {
        console.error(
          "Failed to initialize university layers:",
          error
        );

        /*
         * The rest of the map remains usable even when the
         * university GeoJSON layer cannot be initialized.
         */
        setMapInstance(
          map
        );
      }
    }

    map.once(
      "load",
      handleMapLoad
    );

    return () => {
      map.off(
        "load",
        handleMapLoad
      );

      map.remove();

      mapRef.current =
        null;
    };
  }, []);

  /*
   * In editor mode, move to the university selected from search
   * or to the active project's university.
   *
   * Community submissions use fitBounds inside
   * PublicSubmissionZonesLayer.
   */
  useEffect(() => {
    if (
      !mapInstance ||
      workspaceMode !==
        "editor" ||
      selectedCenterLng ===
        null ||
      selectedCenterLat ===
        null
    ) {
      return;
    }

    if (
      !Number.isFinite(
        selectedCenterLng
      ) ||
      !Number.isFinite(
        selectedCenterLat
      )
    ) {
      return;
    }

    mapInstance.flyTo({
      center: [
        selectedCenterLng,
        selectedCenterLat,
      ],

      zoom: 16,

      speed: 1.2,
      curve: 1.2,

      essential: true,
    });
  }, [
    mapInstance,
    workspaceMode,
    selectedCenterLng,
    selectedCenterLat,
  ]);

  /*
   * Find and recolor the university polygon associated with the
   * current editor selection or current community submission.
   */
  useEffect(() => {
    if (!mapInstance) {
      return;
    }

    const map =
      mapInstance;

    let cancelled =
      false;

    async function updateUniversitySelection() {
      if (
        selectedCenterLng ===
          null ||
        selectedCenterLat ===
          null ||
        !Number.isFinite(
          selectedCenterLng
        ) ||
        !Number.isFinite(
          selectedCenterLat
        )
      ) {
        setSelectedUniversityPolygon(
          map,
          null
        );

        return;
      }

      try {
        const matchedFeatureId =
          await findUniversityPolygonId(
            selectedCenterLng,
            selectedCenterLat
          );

        if (cancelled) {
          return;
        }

        await waitForUniversitySourceReady(
          map
        );

        if (cancelled) {
          return;
        }

        setSelectedUniversityPolygon(
          map,
          matchedFeatureId
        );

        if (
          matchedFeatureId ===
          null
        ) {
          console.info(
            "No university polygon contains the selected coordinate:",
            {
              longitude:
                selectedCenterLng,

              latitude:
                selectedCenterLat,
            }
          );
        }
      } catch (error) {
        if (cancelled) {
          return;
        }

        console.error(
          "Failed to match the selected university polygon:",
          error
        );

        setSelectedUniversityPolygon(
          map,
          null
        );
      }
    }

    void updateUniversitySelection();

    return () => {
      cancelled =
        true;
    };
  }, [
    mapInstance,
    selectedCenterLng,
    selectedCenterLat,
  ]);

  /*
   * Owner project zones are loaded only in the editor workspace.
   * Public submission zones are loaded by the community API.
   */
  useEffect(() => {
    let cancelled =
      false;

    if (!activeProject) {
      clearZones();

      return;
    }

    if (
      workspaceMode !==
      "editor"
    ) {
      return;
    }

    const projectId =
      activeProject.id;

    startLoading(
      projectId
    );

    async function loadZones() {
      try {
        const zones =
          await getProjectZones(
            projectId
          );

        if (cancelled) {
          return;
        }

        setZones(
          projectId,
          zones
        );
      } catch (error) {
        if (cancelled) {
          return;
        }

        console.error(
          "Failed to load project zones:",
          error
        );

        failLoading(
          error instanceof Error
            ? error.message
            : "Failed to load project zones"
        );
      }
    }

    void loadZones();

    return () => {
      cancelled =
        true;
    };
  }, [
    activeProject,
    workspaceMode,
    startLoading,
    setZones,
    failLoading,
    clearZones,
  ]);

  const showEditorLayers =
    mapInstance !== null &&
    workspaceMode ===
      "editor";

  const showPolygonEditor =
    showEditorLayers &&
    activeProject !== null &&
    activeProject.status ===
      "draft";

  const showCommunityLayers =
    mapInstance !== null &&
    workspaceMode ===
      "community";

  return (
    <>
      <div
        ref={
          mapContainerRef
        }
        className="map-container"
      />

      {showEditorLayers && (
        <SavedZonesLayer
          map={
            mapInstance
          }
        />
      )}

      {showPolygonEditor && (
        <ZonePolygonEditor
          map={
            mapInstance
          }
        />
      )}

      {showCommunityLayers && (
        <PublicSubmissionZonesLayer
          map={
            mapInstance
          }
        />
      )}
    </>
  );
}