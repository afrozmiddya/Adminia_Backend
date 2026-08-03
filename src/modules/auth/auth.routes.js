import express from "express";

import {
  loginSuperAdmin,
  loginCollegeAdmin,
  loginStudent,
  changePassword
} from "./auth.controller.js";

import { verifyToken } from "../../middlewares/auth.middleware.js";

import { validate } from "../../middlewares/validate.middleware.js";

import { loginSchema } from "../../validations/auth.validation.js";

import {authRateLimiter} from "../../middlewares/rateLimit.middleware.js";

const router = express.Router();

router.post(
  "/super-admin/login",
  authRateLimiter,
  validate(loginSchema),
  loginSuperAdmin
);

router.post(
  "/college-admin/login",
  authRateLimiter,
  validate(loginSchema),
  loginCollegeAdmin
);

router.post(
  "/student/login",
  authRateLimiter,
  validate(loginSchema),
  loginStudent
);

router.patch(
  "/change-password",
  verifyToken,
  changePassword
);

export default router;