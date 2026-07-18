// src/features/zones/zoneTypes.ts

import type {
  GeoJSONPolygon,
  ZoneGeometry,
} from "../../types/geo";

export type ZoneEditorMode =
  | "idle"
  | "drawing"
  | "form"
  | "saving";

export type SavedZone = {
  id: string;
  projectId: string;
  createdBy: string;

  name: string;
  description: string;
  color: string;

  boundary: ZoneGeometry;

  sortOrder: number;

  createdAt: string;
  updatedAt: string;
};

export type CreateZoneInput = {
  projectId: string;

  name: string;
  description: string;
  color: string;

  boundary: GeoJSONPolygon;

  sortOrder: number;
};

export type UpdateZoneInput = {
  zoneId: string;

  name: string;
  description: string;
  color: string;

  boundary: GeoJSONPolygon;
};