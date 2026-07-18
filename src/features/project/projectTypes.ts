// src/features/project/projectTypes.ts

export type ProjectStatus =
  | "draft"
  | "submitted"
  | "under_review"
  | "revision_requested"
  | "approved"
  | "rejected";

export type UniversitySearchResult = {
  provider: "maptiler";

  providerPlaceId: string;

  name: string;
  address: string;

  centerLng: number;
  centerLat: number;
};

export type SelectedUniversity =
  UniversitySearchResult;

export type ActiveProject = {
  /**
   * UUID from public.zone_projects.id
   */
  id: string;

  /**
   * UUID from public.universities.id
   */
  universityId: string;

  projectName: string;

  universityName: string;
  universityAddress: string;

  centerLng: number;
  centerLat: number;

  status: ProjectStatus;

  createdAt: string;
  updatedAt: string;
};