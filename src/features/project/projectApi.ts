// src/features/project/projectApi.ts

import { supabase } from "../../lib/supabase";

import type {
  ActiveProject,
  SelectedUniversity,
} from "./projectTypes";

type CreateProjectInput = {
  university: SelectedUniversity;
  projectName: string;
};

function isActiveProject(
  value: unknown
): value is ActiveProject {
  if (
    !value ||
    typeof value !== "object"
  ) {
    return false;
  }

  const project =
    value as Record<string, unknown>;

  return (
    typeof project.id === "string" &&
    typeof project.universityId === "string" &&
    typeof project.projectName === "string" &&
    typeof project.universityName === "string" &&
    typeof project.universityAddress === "string" &&
    typeof project.centerLng === "number" &&
    typeof project.centerLat === "number" &&
    typeof project.status === "string" &&
    typeof project.createdAt === "string" &&
    typeof project.updatedAt === "string"
  );
}

export async function createProject(
  input: CreateProjectInput
): Promise<ActiveProject> {
  const projectName =
    input.projectName.trim();

  if (projectName.length < 3) {
    throw new Error(
      "Project name must contain at least 3 characters"
    );
  }

  const { data, error } =
    await supabase.rpc(
      "create_zone_project",
      {
        p_provider:
          input.university.provider,

        p_provider_place_id:
          input.university
            .providerPlaceId,

        p_university_name:
          input.university.name,

        p_address:
          input.university.address ||
          null,

        p_center_lng:
          input.university.centerLng,

        p_center_lat:
          input.university.centerLat,

        p_project_name:
          projectName,
      }
    );

  if (error) {
    throw error;
  }

  if (!isActiveProject(data)) {
    console.error(
      "Unexpected project RPC response:",
      data
    );

    throw new Error(
      "Supabase returned an invalid project response"
    );
  }

  return data;
}
export type SubmitProjectResult = {
  id: string;

  status: "submitted";

  zoneCount: number;

  submittedAt: string;
  updatedAt: string;
};

function isSubmitProjectResult(
  value: unknown
): value is SubmitProjectResult {
  if (
    !value ||
    typeof value !== "object"
  ) {
    return false;
  }

  const result =
    value as Record<string, unknown>;

  return (
    typeof result.id === "string" &&
    result.status === "submitted" &&
    typeof result.zoneCount ===
      "number" &&
    typeof result.submittedAt ===
      "string" &&
    typeof result.updatedAt ===
      "string"
  );
}

export async function submitZoneProject(
  projectId: string
): Promise<SubmitProjectResult> {
  const {
    data,
    error,
  } = await supabase.rpc(
    "submit_zone_project",
    {
      p_project_id:
        projectId,
    }
  );

  if (error) {
    throw error;
  }

  if (
    !isSubmitProjectResult(data)
  ) {
    console.error(
      "Unexpected submit response:",
      data
    );

    throw new Error(
      "Supabase returned an invalid submission response"
    );
  }

  return data;
}
export type DeleteProjectResult = {
  projectId: string;
  previousStatus: string;

  deletedZoneCount: number;
  deletedVoteCount: number;
};

function isDeleteProjectResult(
  value: unknown
): value is DeleteProjectResult {
  if (
    !value ||
    typeof value !== "object"
  ) {
    return false;
  }

  const result =
    value as Record<string, unknown>;

  return (
    typeof result.projectId ===
      "string" &&
    typeof result.previousStatus ===
      "string" &&
    typeof result.deletedZoneCount ===
      "number" &&
    typeof result.deletedVoteCount ===
      "number"
  );
}

export async function deleteZoneProject(
  projectId: string
): Promise<DeleteProjectResult> {
  const {
    data,
    error,
  } = await supabase.rpc(
    "delete_zone_project",
    {
      p_project_id: projectId,
    }
  );

  if (error) {
    throw error;
  }

  if (!isDeleteProjectResult(data)) {
    console.error(
      "Unexpected project deletion response:",
      data
    );

    throw new Error(
      "Supabase returned an invalid project deletion response"
    );
  }

  return data;
}