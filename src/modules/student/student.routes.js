import express from "express";
import {createStudent, getStudents} from "./student.controllers.js";
import {verifyToken,} from "../../middlewares/auth.middleware.js";
import {allowRoles,} from "../../middlewares/role.middleware.js";

const router = express.Router();

// Create student
router.post("/create",verifyToken,allowRoles("COLLEGE_ADMIN"),createStudent);

// Get students
router.get("/", verifyToken, allowRoles("COLLEGE_ADMIN", "SUPER_ADMIN"), getStudents);

export default router;