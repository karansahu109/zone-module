// src/features/zones/zoneApi.ts

import {
  supabase,
} from "../../lib/supabase";

import type {
  GeoJSONMultiPolygon,
  GeoJSONPolygon,
} from "../../types/geo";

import type {
  CreateZoneInput,
  SavedZone,
  UpdateZoneInput,
} from "./zoneTypes";

type ZoneDatabaseRow = {
  id: string;

  project_id: string;
  created_by: string;

  name: string;
  description: string;
  color: string;

  boundary:
    | GeoJSONPolygon
    | GeoJSONMultiPolygon;

  sort_order: number;

  created_at: string;
  updated_at: string;
};

function mapZoneRow(
  row: ZoneDatabaseRow
): SavedZone {
  return {
    id: row.id,

    projectId:
      row.project_id,

    createdBy:
      row.created_by,

    name: row.name,

    description:
      row.description,

    color: row.color,

    boundary:
      row.boundary,

    sortOrder:
      row.sort_order,

    createdAt:
      row.created_at,

    updatedAt:
      row.updated_at,
  };
}

async function getZoneById(
  zoneId: string
): Promise<SavedZone> {
  const {
    data,
    error,
  } = await supabase
    .from("zones")
    .select(`
      id,
      project_id,
      created_by,
      name,
      description,
      color,
      boundary,
      sort_order,
      created_at,
      updated_at
    `)
    .eq("id", zoneId)
    .single();

  if (error) {
    throw error;
  }

  if (!data) {
    throw new Error(
      "Supabase did not return the zone"
    );
  }

  return mapZoneRow(
    data as ZoneDatabaseRow
  );
}

function validateZoneFields(
  name: string,
  description: string,
  color: string
) {
  if (
    name.length < 2 ||
    name.length > 80
  ) {
    throw new Error(
      "Zone name must contain 2 to 80 characters"
    );
  }

  if (
    description.length < 5 ||
    description.length > 600
  ) {
    throw new Error(
      "Zone description must contain 5 to 600 characters"
    );
  }

  if (
    !/^#[0-9a-fA-F]{6}$/.test(
      color
    )
  ) {
    throw new Error(
      "Zone color must be a valid six-digit hex color"
    );
  }
}

export async function createZone(
  input: CreateZoneInput
): Promise<SavedZone> {
  const name =
    input.name.trim();

  const description =
    input.description.trim();

  const color =
    input.color.trim();

  validateZoneFields(
    name,
    description,
    color
  );

  const {
    data: zoneId,
    error,
  } = await supabase.rpc(
    "create_zone",
    {
      p_project_id:
        input.projectId,

      p_name:
        name,

      p_description:
        description,

      p_color:
        color,

      p_boundary:
        input.boundary,

      p_sort_order:
        input.sortOrder,
    }
  );

  if (error) {
    throw error;
  }

  if (
    typeof zoneId !== "string"
  ) {
    throw new Error(
      "Supabase did not return a valid zone ID"
    );
  }

  return getZoneById(zoneId);
}

export async function updateZone(
  input: UpdateZoneInput
): Promise<SavedZone> {
  const name =
    input.name.trim();

  const description =
    input.description.trim();

  const color =
    input.color.trim();

  validateZoneFields(
    name,
    description,
    color
  );

  const {
    data: zoneId,
    error,
  } = await supabase.rpc(
    "update_zone",
    {
      p_zone_id:
        input.zoneId,

      p_name:
        name,

      p_description:
        description,

      p_color:
        color,

      p_boundary:
        input.boundary,
    }
  );

  if (error) {
    throw error;
  }

  if (
    typeof zoneId !== "string"
  ) {
    throw new Error(
      "Supabase did not return the updated zone ID"
    );
  }

  return getZoneById(zoneId);
}

export async function getProjectZones(
  projectId: string
): Promise<SavedZone[]> {
  const {
    data,
    error,
  } = await supabase
    .from("zones")
    .select(`
      id,
      project_id,
      created_by,
      name,
      description,
      color,
      boundary,
      sort_order,
      created_at,
      updated_at
    `)
    .eq(
      "project_id",
      projectId
    )
    .order(
      "sort_order",
      {
        ascending: true,
      }
    );

  if (error) {
    throw error;
  }

  return (
    (data ?? []) as
      ZoneDatabaseRow[]
  ).map(mapZoneRow);
}

export async function deleteZone(
  zoneId: string
): Promise<void> {
  const {
    error,
  } = await supabase.rpc(
    "delete_zone",
    {
      p_zone_id:
        zoneId,
    }
  );

  if (error) {
    throw error;
  }
}