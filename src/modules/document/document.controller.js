import { uploadDocumentService, getMyDocumentsService, verifyDocumentService, rejectDocumentService, getApplicationDocumentsService, getAllCollegeDocumentsService } from "./document.service.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { successResponse } from "../../utils/response.js";
// ==============================
// UPLOAD DOCUMENT
// ==============================

export const uploadDocument =
    asyncHandler(
        async (req, res) => {



            const result =
                await uploadDocumentService(
                    req.user.id,
                    req.file,
                    req.body.type,
                    req.user,
                    req.requestContext
                );

            return successResponse(res, {
                message: "Document uploaded successfully",
                data: result,
            });
        }
    );

// ==============================
// GET MY DOCUMENTS
// ==============================

export const getMyDocuments =

    asyncHandler(
        async (req, res) => {


            const result =
                await getMyDocumentsService(
                    req.user.id
                );

            return successResponse(res, {
                message: "Documents fetched successfully",
                data: result,
            });
        }
    );
// ==============================
// VERIFY DOCUMENT
// ==============================

export const verifyDocument =
    asyncHandler(
        async (req, res) => {

            const result =
                await verifyDocumentService(
                    req.params.id,
                    req.user,
                    req.requestContext
                );

            return successResponse(res, {
                message: "Document verified",
                data: result,
            });
        }
    );

// ==============================
// REJECT DOCUMENT
// ==============================

export const rejectDocument =
    asyncHandler(
        async (req, res) => {

            const result =
                await rejectDocumentService(
                    req.params.id,
                    req.user,
                    req.body.remark,
                    req.requestContext
                );

            return successResponse(res, {
                message: "Document rejected",
                data: result,
            });

        }
    );
// ==============================
// GET APPLICATION DOCUMENTS
// ==============================

export const getApplicationDocuments =
    asyncHandler(
        async (req, res) => {

            const result =
                await getApplicationDocumentsService(
                    req.params.applicationId,
                    req.user
                );

            return successResponse(res, {
                message: "Application documents fetched successfully",
                data: result,
            });

        }
    );

// ==============================
// GET ALL COLLEGE DOCUMENTS
// ==============================

export const getAllCollegeDocuments =
    asyncHandler(
        async (req, res) => {
            const result =
                await getAllCollegeDocumentsService(
                    req.user.collegeId
                );

            return successResponse(res, {
                message: "College documents fetched successfully",
                data: result,
            });
        }
    );
