import {
  getPhaseStatusService,
  updatePhaseService,
} from "./phase.service.js";

import { asyncHandler } from "../../utils/asyncHandler.js";
import { successResponse } from "../../utils/response.js";

// Get current phase status
export const getPhaseStatus = asyncHandler(
  async (req, res) => {

    const result =
      await getPhaseStatusService(
        req.user.collegeId
      );

    return successResponse(res, {
      message: "Phase status fetched successfully",
      data: {
        phase1Enabled: result.phase1Enabled,
        phase2Enabled: result.phase2Enabled,
        phase1Deadline: result.phase1Deadline,
        phase2Deadline: result.phase2Deadline,
      },
    });

  }
);

// Enable Phase 1
export const enablePhase1 = asyncHandler(
  async (req, res) => {
    const { deadline } = req.body;
    
    const result =
      await updatePhaseService(
        req.user.collegeId,
        {
          phase1Enabled: true,
          phase1Deadline: deadline ? new Date(deadline) : null,
        }
      );

    return successResponse(res, {
      message: "Phase 1 enabled",
      data: result,
    });
  }
);

// Disable Phase 1
export const disablePhase1 = asyncHandler(
  async (req, res) => {

    const result =
      await updatePhaseService(
        req.user.collegeId,
        {
          phase1Enabled: false,
        }
      );

    return successResponse(res, {
      message: "Phase 1 disabled",
      data: result,
    });

  }
);

// Enable Phase 2
export const enablePhase2 = asyncHandler(
  async (req, res) => {
    const { deadline } = req.body;
    
    const result =
      await updatePhaseService(
        req.user.collegeId,
        {
          phase2Enabled: true,
          phase2Deadline: deadline ? new Date(deadline) : null,
        }
      );

    return successResponse(res, {
      message: "Phase 2 enabled",
      data: result,
    });
  }
);

// Disable Phase 2
export const disablePhase2 = asyncHandler(
  async (req, res) => {

    const result =
      await updatePhaseService(
        req.user.collegeId,
        {
          phase2Enabled: false,
        }
      );

    return successResponse(res, {
      message: "Phase 2 disabled",
      data: result,
    });

  }
);
