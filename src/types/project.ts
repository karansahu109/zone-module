// src/types/project.ts

// src/types/project.ts

export type UniversitySearchResult = {
  provider: string;
  providerPlaceId: string;

  name: string;
  address: string;

  centerLng: number;
  centerLat: number;
};

export type SegmentationProject = {
  id: string;
  projectName: string;

  universityName: string;
  universityAddress: string;

  provider: "maptiler";
  providerPlaceId: string;

  centerLng: number;
  centerLat: number;

  createdAt: string;
};