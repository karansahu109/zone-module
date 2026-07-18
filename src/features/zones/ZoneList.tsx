// src/features/zones/ZoneList.tsx

import {
  useProjectZonesStore,
} from "./projectZonesStore";

export function ZoneList() {
  const zones =
    useProjectZonesStore(
      (state) => state.zones
    );

  const selectedZoneId =
    useProjectZonesStore(
      (state) =>
        state.selectedZoneId
    );

  const hoveredZoneId =
    useProjectZonesStore(
      (state) =>
        state.hoveredZoneId
    );

  const loading =
    useProjectZonesStore(
      (state) => state.loading
    );

  const error =
    useProjectZonesStore(
      (state) => state.error
    );

  const selectZone =
    useProjectZonesStore(
      (state) =>
        state.selectZone
    );

  const hoverZone =
    useProjectZonesStore(
      (state) =>
        state.hoverZone
    );

  if (loading) {
    return (
      <div className="zone-list-state">
        Loading saved zones…
      </div>
    );
  }

  if (error) {
    return (
      <div className="error-state">
        {error}
      </div>
    );
  }

  if (zones.length === 0) {
    return (
      <div className="zone-list-state">
        No zones have been created yet.
      </div>
    );
  }

  return (
    <div className="zone-list">
      <div className="zone-list-header">
        <span>Campus zones</span>

        <strong>
          {zones.length}
        </strong>
      </div>

      <div className="zone-list-items">
        {zones.map(
          (zone, index) => {
            const selected =
              selectedZoneId ===
              zone.id;

            const hovered =
              hoveredZoneId ===
              zone.id;

            return (
              <button
                key={zone.id}
                type="button"
                className={[
                  "zone-list-item",

                  selected
                    ? "selected"
                    : "",

                  hovered
                    ? "hovered"
                    : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={() => {
                  selectZone(zone.id);
                }}
                onMouseEnter={() => {
                  hoverZone(zone.id);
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

                <span
                  className="zone-list-arrow"
                  aria-hidden="true"
                >
                  ›
                </span>
              </button>
            );
          }
        )}
      </div>
    </div>
  );
}