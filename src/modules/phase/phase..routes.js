
import express from "express";
import {getPhaseStatus,enablePhase1,disablePhase1,enablePhase2,disablePhase2,} from "./phase.controller.js";
import {verifyToken,} from "../../middlewares/auth.middleware.js";
import {allowRoles,} from "../../middlewares/role.middleware.js";

const router = express.Router();

// Get phase status - Allowed for STUDENTS and COLLEGE_ADMIN
router.get("/status", verifyToken, allowRoles("COLLEGE_ADMIN", "STUDENT"), getPhaseStatus);

// Phase 1 - Only COLLEGE_ADMIN
router.patch("/phase1/enable", verifyToken, allowRoles("COLLEGE_ADMIN"), enablePhase1);
router.patch("/phase1/disable", verifyToken, allowRoles("COLLEGE_ADMIN"), disablePhase1);

// Phase 2 - Only COLLEGE_ADMIN
router.patch("/phase2/enable", verifyToken, allowRoles("COLLEGE_ADMIN"), enablePhase2);
router.patch("/phase2/disable", verifyToken, allowRoles("COLLEGE_ADMIN"), disablePhase2);

export default router;