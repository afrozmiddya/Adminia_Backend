import express from "express";
import { uploadDocument, getMyDocuments, verifyDocument, rejectDocument, getApplicationDocuments, getAllCollegeDocuments, downloadStudentDocuments, downloadBulkDocuments } from "./document.controller.js";
import { verifyToken } from "../../middlewares/auth.middleware.js";
import { allowRoles } from "../../middlewares/role.middleware.js";
import { upload } from "../../middlewares/multer.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { uploadDocumentSchema, rejectDocumentSchema } from "../../validations/document.validation.js";


const router = express.Router();

// ==============================
// STUDENT DOCUMENT UPLOAD
// ==============================

// Upload document
router.post(
    "/upload",

    verifyToken,

    allowRoles("STUDENT"),

    upload.single("file"),

    validate(
        uploadDocumentSchema
    ),

    uploadDocument
);

// Get my documents
router.get(
    "/my-documents",
    verifyToken,
    allowRoles("STUDENT"),
    getMyDocuments
);

// =================================
// ADMIN ROUTES
// =================================

// Verify document
router.patch(
    "/:id/verify",

    verifyToken,

    allowRoles(
        "COLLEGE_ADMIN",
        "SUPER_ADMIN"
    ),

    verifyDocument
);

// Reject document
router.patch(
    "/:id/reject",

    verifyToken,

    allowRoles(
        "COLLEGE_ADMIN",
        "SUPER_ADMIN"
    ),

    validate(
        rejectDocumentSchema
    ),

    rejectDocument
);
// Get documents by application
router.get(
    "/application/:applicationId",

    verifyToken,

    allowRoles(
        "COLLEGE_ADMIN",
        "SUPER_ADMIN"
    ),

    getApplicationDocuments
);

// Get all documents for a college
router.get(
    "/college",
    verifyToken,
    allowRoles("COLLEGE_ADMIN", "SUPER_ADMIN"),
    getAllCollegeDocuments
);

// Download student documents
router.post(
    "/student",
    verifyToken,
    allowRoles("COLLEGE_ADMIN", "SUPER_ADMIN"),
    downloadStudentDocuments
);

// Download bulk documents
router.post(
    "/bulk",
    verifyToken,
    allowRoles("COLLEGE_ADMIN", "SUPER_ADMIN"),
    downloadBulkDocuments
);

export default router;

