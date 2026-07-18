// src/features/community/publicSubmissionsApi.ts

import {
  supabase,
} from "../../lib/supabase";

import type {
  GeoJSONMultiPolygon,
  GeoJSONPolygon,
} from "../../types/geo";

import type {
  ProjectStatus,
} from "../project/projectTypes";

import type {
  SavedZone,
} from "../zones/zoneTypes";

import type {
  PublicSubmissionDetail,
  PublicSubmissionSummary,
  PublicUniversity,
  VoteResult,
} from "./publicSubmissionTypes";

type CountRelation =
  | {
      count: number;
    }
  | Array<{
      count: number;
    }>
  | null;

type GeoJSONPoint = {
  type: "Point";
  coordinates: [
    number,
    number,
  ];
};

type UniversityRow = {
  id: string;

  name: string;
  address: string | null;

  center: unknown;
};

type ProjectRow = {
  id: string;

  owner_id: string;
  university_id: string;

  title: string;
  description: string | null;

  status: ProjectStatus;
  version: number;

  submitted_at:
    | string
    | null;

  created_at: string;
  updated_at: string;

  university:
    | UniversityRow
    | UniversityRow[]
    | null;

  zones?: CountRelation;
  votes?: CountRelation;
};

type ZoneRow = {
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

function readCount(
  value:
    | CountRelation
    | undefined
): number {
  if (!value) {
    return 0;
  }

  if (Array.isArray(value)) {
    const first =
      value[0];

    return typeof first?.count ===
      "number"
      ? first.count
      : 0;
  }

  return typeof value.count ===
    "number"
    ? value.count
    : 0;
}

function parsePointGeometry(
  value: unknown
): GeoJSONPoint | null {
  let candidate =
    value;

  /*
   * Some PostgREST configurations return geometry as a
   * JSON string rather than an already parsed object.
   */
  if (
    typeof candidate ===
      "string"
  ) {
    try {
      candidate =
        JSON.parse(candidate);
    } catch {
      return null;
    }
  }

  if (
    !candidate ||
    typeof candidate !==
      "object"
  ) {
    return null;
  }

  const geometry =
    candidate as Record<
      string,
      unknown
    >;

  if (
    geometry.type !==
      "Point" ||
    !Array.isArray(
      geometry.coordinates
    ) ||
    geometry.coordinates.length <
      2
  ) {
    return null;
  }

  const longitude =
    Number(
      geometry.coordinates[0]
    );

  const latitude =
    Number(
      geometry.coordinates[1]
    );

  if (
    !Number.isFinite(
      longitude
    ) ||
    !Number.isFinite(
      latitude
    )
  ) {
    return null;
  }

  return {
    type: "Point",

    coordinates: [
      longitude,
      latitude,
    ],
  };
}

function readUniversity(
  value:
    | UniversityRow
    | UniversityRow[]
    | null
): PublicUniversity {
  const university =
    Array.isArray(value)
      ? value[0]
      : value;

  if (!university) {
    throw new Error(
      "Submission is missing university information"
    );
  }

  const center =
    parsePointGeometry(
      university.center
    );

  if (!center) {
    throw new Error(
      `University "${university.name}" has an invalid center geometry`
    );
  }

  return {
    id:
      university.id,

    name:
      university.name,

    address:
      university.address ?? "",

    centerLng:
      center.coordinates[0],

    centerLat:
      center.coordinates[1],
  };
}

function mapZone(
  row: ZoneRow
): SavedZone {
  return {
    id:
      row.id,

    projectId:
      row.project_id,

    createdBy:
      row.created_by,

    name:
      row.name,

    description:
      row.description,

    color:
      row.color,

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

function mapProjectSummary(
  row: ProjectRow,
  currentUserId: string,
  votedProjectIds: Set<string>
): PublicSubmissionSummary {
  return {
    id:
      row.id,

    ownerId:
      row.owner_id,

    universityId:
      row.university_id,

    title:
      row.title,

    description:
      row.description ?? "",

    status:
      row.status,

    version:
      row.version,

    zoneCount:
      readCount(
        row.zones
      ),

    voteCount:
      readCount(
        row.votes
      ),

    hasVoted:
      votedProjectIds.has(
        row.id
      ),

    isOwner:
      row.owner_id ===
      currentUserId,

    submittedAt:
      row.submitted_at,

    createdAt:
      row.created_at,

    updatedAt:
      row.updated_at,

    university:
      readUniversity(
        row.university
      ),
  };
}

async function getCurrentUserId(): Promise<string> {
  const {
    data,
    error,
  } =
    await supabase.auth.getUser();

  if (error) {
    throw error;
  }

  if (!data.user) {
    throw new Error(
      "Authentication required"
    );
  }

  return data.user.id;
}

const PROJECT_SELECT = `
  id,
  owner_id,
  university_id,
  title,
  description,
  status,
  version,
  submitted_at,
  created_at,
  updated_at,

  university:universities!zone_projects_university_id_fkey (
    id,
    name,
    address,
    center
  ),

  zones (
    count
  ),

  votes:zone_project_votes (
    count
  )
`;

export async function getPublicSubmissions(): Promise<
  PublicSubmissionSummary[]
> {
  const currentUserId =
    await getCurrentUserId();

  const {
    data,
    error,
  } = await supabase
    .from("zone_projects")
    .select(PROJECT_SELECT)
    .in(
      "status",
      [
        "submitted",
        "under_review",
        "approved",
      ]
    )
    .order(
      "submitted_at",
      {
        ascending: false,
      }
    );

  if (error) {
    throw error;
  }

  const rows =
    (data ?? []) as unknown as
      ProjectRow[];

  const projectIds =
    rows.map(
      (row) => row.id
    );

  const votedProjectIds =
    new Set<string>();

  if (
    projectIds.length > 0
  ) {
    const {
      data: voteRows,
      error: voteError,
    } = await supabase
      .from(
        "zone_project_votes"
      )
      .select(
        "project_id"
      )
      .eq(
        "user_id",
        currentUserId
      )
      .in(
        "project_id",
        projectIds
      );

    if (voteError) {
      throw voteError;
    }

    for (
      const vote of
        voteRows ?? []
    ) {
      if (
        typeof vote.project_id ===
          "string"
      ) {
        votedProjectIds.add(
          vote.project_id
        );
      }
    }
  }

  return rows.map(
    (row) =>
      mapProjectSummary(
        row,
        currentUserId,
        votedProjectIds
      )
  );
}

export async function getPublicSubmission(
  projectId: string
): Promise<
  PublicSubmissionDetail
> {
  const currentUserId =
    await getCurrentUserId();

  const [
    projectResult,
    zonesResult,
    voteResult,
  ] = await Promise.all([
    supabase
      .from("zone_projects")
      .select(
        PROJECT_SELECT
      )
      .eq(
        "id",
        projectId
      )
      .in(
        "status",
        [
          "submitted",
          "under_review",
          "approved",
        ]
      )
      .single(),

    supabase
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
      ),

    supabase
      .from(
        "zone_project_votes"
      )
      .select(
        "project_id"
      )
      .eq(
        "project_id",
        projectId
      )
      .eq(
        "user_id",
        currentUserId
      )
      .maybeSingle(),
  ]);

  if (
    projectResult.error
  ) {
    throw projectResult.error;
  }

  if (
    zonesResult.error
  ) {
    throw zonesResult.error;
  }

  if (
    voteResult.error
  ) {
    throw voteResult.error;
  }

  const votedProjectIds =
    new Set<string>();

  if (voteResult.data) {
    votedProjectIds.add(
      projectId
    );
  }

  const summary =
    mapProjectSummary(
      projectResult.data as unknown as
        ProjectRow,

      currentUserId,

      votedProjectIds
    );

  return {
    ...summary,

    zones:
      (
        zonesResult.data ??
        []
      ).map(
        (row) =>
          mapZone(
            row as ZoneRow
          )
      ),
  };
}

function isVoteResult(
  value: unknown
): value is VoteResult {
  if (
    !value ||
    typeof value !==
      "object"
  ) {
    return false;
  }

  const result =
    value as Record<
      string,
      unknown
    >;

  return (
    typeof result.projectId ===
      "string" &&
    typeof result.hasVoted ===
      "boolean" &&
    typeof result.voteCount ===
      "number"
  );
}

export async function togglePublicSubmissionVote(
  projectId: string
): Promise<VoteResult> {
  const {
    data,
    error,
  } = await supabase.rpc(
    "toggle_zone_project_vote",
    {
      p_project_id:
        projectId,
    }
  );

  if (error) {
    throw error;
  }

  if (
    !isVoteResult(data)
  ) {
    console.error(
      "Unexpected vote response:",
      data
    );

    throw new Error(
      "Supabase returned an invalid vote response"
    );
  }

  return data;
}