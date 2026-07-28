import express from "express";
import { getDashboardMetrics, getColleges, getStudents, getLogs } from "./superAdmin.controller.js";
import { verifyToken } from "../../middlewares/auth.middleware.js";
import { allowRoles } from "../../middlewares/role.middleware.js";

const router = express.Router();

// All routes here should be protected by SUPER_ADMIN role
router.use(verifyToken, allowRoles("SUPER_ADMIN"));

router.get("/dashboard", getDashboardMetrics);
router.get("/colleges", getColleges);
router.get("/students", getStudents);
router.get("/logs", getLogs);

export default router;
