import { asyncHandler } from "../../utils/asyncHandler.js";
import { successResponse } from "../../utils/response.js";
import { registerCollegeService, updateCollegeService } from "./college.service.js";

export const registerCollege = asyncHandler(
  async (req, res) => {
    const result = await registerCollegeService(req.body);

    return successResponse(res, {
      status: 201,
      message: "College registered successfully",
      data: result,
    });
  }
);

export const updateCollege = asyncHandler(
  async (req, res) => {
    const { id } = req.params;
    const result = await updateCollegeService(id, req.body);

    return successResponse(res, {
      status: 200,
      message: "College updated successfully",
      data: result,
    });
  }
);
