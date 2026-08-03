import { asyncHandler } from "../../utils/asyncHandler.js";
import { successResponse } from "../../utils/response.js";
import {
  loginSuperAdminService,
  loginCollegeAdminService,
  loginStudentService,
  changePasswordService,
} from "./auth.service.js";

export const loginSuperAdmin = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const data = await loginSuperAdminService(email, password);
  return successResponse(res, {
    message: "Login successful",
    data,
  });
});

export const loginCollegeAdmin = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const data = await loginCollegeAdminService(email, password);
  return successResponse(res, {
    message: "College admin login successful",
    data,
  });
});

export const loginStudent = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const data = await loginStudentService(email, password);
  return successResponse(res, {
    message: "Student login successful",
    data,
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { currentPassword, newPassword } = req.body;
  
  const data = await changePasswordService(userId, currentPassword, newPassword);
  
  return successResponse(res, {
    message: data.message,
    data,
  });
});