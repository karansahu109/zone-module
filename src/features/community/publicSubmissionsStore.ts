// src/features/community/publicSubmissionsStore.ts

import {
  create,
} from "zustand";

import type {
  PublicSubmissionDetail,
  PublicSubmissionSummary,
  VoteResult,
} from "./publicSubmissionTypes";

type PublicSubmissionsState = {
  submissions:
    PublicSubmissionSummary[];

  selectedSubmission:
    PublicSubmissionDetail | null;

  selectedZoneId:
    string | null;

  hoveredZoneId:
    string | null;

  listLoading: boolean;
  detailLoading: boolean;

  error: string | null;

  startListLoading: () => void;

  setSubmissions: (
    submissions:
      PublicSubmissionSummary[]
  ) => void;

  startDetailLoading: () => void;

  setSelectedSubmission: (
    submission:
      PublicSubmissionDetail
  ) => void;

  clearSelectedSubmission:
    () => void;

  selectZone: (
    zoneId: string | null
  ) => void;

  hoverZone: (
    zoneId: string | null
  ) => void;

  applyVoteResult: (
    result: VoteResult
  ) => void;

  removeSubmission: (
    projectId: string
  ) => void;

  fail: (
    message: string
  ) => void;

  clearError: () => void;

  resetCommunity: () => void;
};

export const usePublicSubmissionsStore =
  create<PublicSubmissionsState>(
    (set) => ({
      submissions: [],

      selectedSubmission: null,

      selectedZoneId: null,
      hoveredZoneId: null,

      listLoading: false,
      detailLoading: false,

      error: null,

      startListLoading: () => {
        set({
          listLoading: true,
          error: null,
        });
      },

      setSubmissions: (
        submissions
      ) => {
        set((state) => {
          const selectedSubmissionId =
            state.selectedSubmission?.id;

          const selectedStillExists =
            selectedSubmissionId
              ? submissions.some(
                  (submission) =>
                    submission.id ===
                    selectedSubmissionId
                )
              : false;

          return {
            submissions,

            selectedSubmission:
              selectedStillExists
                ? state.selectedSubmission
                : null,

            selectedZoneId:
              selectedStillExists
                ? state.selectedZoneId
                : null,

            hoveredZoneId:
              selectedStillExists
                ? state.hoveredZoneId
                : null,

            listLoading: false,
            error: null,
          };
        });
      },

      startDetailLoading: () => {
        set({
          detailLoading: true,

          selectedZoneId: null,
          hoveredZoneId: null,

          error: null,
        });
      },

      setSelectedSubmission: (
        selectedSubmission
      ) => {
        set({
          selectedSubmission,

          detailLoading: false,

          selectedZoneId: null,
          hoveredZoneId: null,

          error: null,
        });
      },

      clearSelectedSubmission: () => {
        set({
          selectedSubmission: null,

          selectedZoneId: null,
          hoveredZoneId: null,

          detailLoading: false,
          error: null,
        });
      },

      selectZone: (
        selectedZoneId
      ) => {
        set({
          selectedZoneId,
          hoveredZoneId: null,
        });
      },

      hoverZone: (
        hoveredZoneId
      ) => {
        set({
          hoveredZoneId,
        });
      },

      applyVoteResult: (
        result
      ) => {
        set((state) => ({
          submissions:
            state.submissions.map(
              (submission) =>
                submission.id ===
                result.projectId
                  ? {
                      ...submission,

                      hasVoted:
                        result.hasVoted,

                      voteCount:
                        result.voteCount,
                    }
                  : submission
            ),

          selectedSubmission:
            state.selectedSubmission
              ?.id ===
            result.projectId
              ? {
                  ...state
                    .selectedSubmission,

                  hasVoted:
                    result.hasVoted,

                  voteCount:
                    result.voteCount,
                }
              : state.selectedSubmission,
        }));
      },

      removeSubmission: (
        projectId
      ) => {
        set((state) => {
          const isSelectedSubmission =
            state.selectedSubmission
              ?.id === projectId;

          return {
            submissions:
              state.submissions.filter(
                (submission) =>
                  submission.id !==
                  projectId
              ),

            selectedSubmission:
              isSelectedSubmission
                ? null
                : state.selectedSubmission,

            selectedZoneId:
              isSelectedSubmission
                ? null
                : state.selectedZoneId,

            hoveredZoneId:
              isSelectedSubmission
                ? null
                : state.hoveredZoneId,

            detailLoading: false,
            error: null,
          };
        });
      },

      fail: (
        error
      ) => {
        set({
          listLoading: false,
          detailLoading: false,
          error,
        });
      },

      clearError: () => {
        set({
          error: null,
        });
      },

      resetCommunity: () => {
        set({
          submissions: [],

          selectedSubmission: null,

          selectedZoneId: null,
          hoveredZoneId: null,

          listLoading: false,
          detailLoading: false,

          error: null,
        });
      },
    })
  );