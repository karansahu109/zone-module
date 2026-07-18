// src/features/community/publicSubmissionTypes.ts

import type {
  ProjectStatus,
} from "../project/projectTypes";

import type {
  SavedZone,
} from "../zones/zoneTypes";

export type PublicUniversity = {
  id: string;

  name: string;
  address: string;

  centerLng: number;
  centerLat: number;
};

export type PublicSubmissionSummary = {
  id: string;

  ownerId: string;
  universityId: string;

  title: string;
  description: string;

  status: ProjectStatus;
  version: number;

  zoneCount: number;
  voteCount: number;

  hasVoted: boolean;
  isOwner: boolean;

  submittedAt: string | null;

  createdAt: string;
  updatedAt: string;

  university: PublicUniversity;
};

export type PublicSubmissionDetail =
  PublicSubmissionSummary & {
    zones: SavedZone[];
  };

export type VoteResult = {
  projectId: string;

  hasVoted: boolean;
  voteCount: number;
};