import { createStudentService, getStudentsService } from "./student.service.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { successResponse } from "../../utils/response.js";

export const createStudent = asyncHandler(
  async (req, res) => {

    const result =
      await createStudentService(
        req.body,
        req.user
      );

    return successResponse(res, {
      status: 201,
      message: "Student created successfully",
      data: result,
    });

  }
);

export const getStudents = asyncHandler(
  async (req, res) => {
    const result = await getStudentsService(req.user.collegeId);
    return successResponse(res, {
      status: 200,
      message: "Students fetched successfully",
      data: result,
    });
  }
);