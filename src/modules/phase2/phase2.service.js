import { prisma }from "../../config/db.js";
import merge from "deepmerge";
import {ALLOWED_PHASE2_KEYS,} from "../../constants/phase2.constants.js";
import {validatePhase2Submission} from "../../validations/phase2.validation.js";
import { workflowService } from "../../services/workflow.service.js";

export const getMyPhase2Service =
    async (userId) => {

        // Student
        const student =
            await prisma.student.findFirst({
                where: {
                    userId,
                    isActive: true,
                },
            });

        if (!student) {

            const error =
                new Error(
                    "Student not found"
                );

            error.status = 404;

            throw error;
        }

        // Phase setting
        const phaseSetting =
            await prisma.phaseSetting.findUnique({
                where: {
                    collegeId:
                        student.collegeId,
                },
            });

        if (
            !phaseSetting ||
            !phaseSetting.phase2Enabled
        ) {

            const error =
                new Error(
                    "Phase 2 is currently closed"
                );

            error.status = 403;

            throw error;
        }

        // Application
        const application =
            await prisma.application.findUnique({
                where: {
                    studentId:
                        student.id,
                },
            });

        if (!application) {

            const error =
                new Error(
                    "Application not found"
                );

            error.status = 404;

            throw error;
        }

        return (
            application.formData
                ?.phase2 || {}
        );
        console.log(application);
    };

export const savePhase2DraftService =
    async (userId, formData) => {

        // Student
        const student =
            await prisma.student.findFirst({
                where: {
                    userId,
                    isActive: true,
                },
            });

        if (!student) {

            const error =
                new Error(
                    "Student not found"
                );

            error.status = 404;

            throw error;
        }

        // Phase setting
        const phaseSetting =
            await prisma.phaseSetting.findUnique({
                where: {
                    collegeId:
                        student.collegeId,
                },
            });

        if (
            !phaseSetting ||
            !phaseSetting.phase2Enabled
        ) {

            const error =
                new Error(
                    "Phase 2 is currently closed"
                );

            error.status = 403;

            throw error;
        }

        // Application
        const application =
            await prisma.application.findUnique({
                where: {
                    studentId:
                        student.id,
                },
            });

        if (!application) {

            const error =
                new Error(
                    "Application not found"
                );

            error.status = 404;

            throw error;
        }

        // Use Workflow Service to check if editing is allowed
        workflowService.canEdit(application, 2, phaseSetting);

        const incomingSections =
            Object.keys(
                formData?.phase2 || {}
            );

        for (
            const section
            of incomingSections
        ) {

            if (
                !ALLOWED_PHASE2_KEYS.includes(
                    section
                )
            ) {

                const error =
                    new Error(
                        `Invalid section: ${section}`
                    );

                error.status = 400;

                throw error;
            }
        }

        // Merge
        const mergedData = {
            ...(application.formData || {}),

            phase2: {
                ...(application.formData?.phase2 || {}),
                ...(formData?.phase2 || {}),
            },
        };

        // Save
        const updated =
            await prisma.application.update({
                where: {
                    id:
                        application.id,
                },

                data: {
                    formData:
                        mergedData,
                },
            });

        return updated;
    };


export const submitPhase2Service =
    async (userId) => {

        // Student
        const student =
            await prisma.student.findFirst({
                where: {
                    userId,
                    isActive: true,
                },
            });

        if (!student) {

            const error =
                new Error(
                    "Student not found"
                );

            error.status = 404;

            throw error;
        }

        // Phase setting
        const phaseSetting =
            await prisma.phaseSetting.findUnique({
                where: {
                    collegeId:
                        student.collegeId,
                },
            });

        if (
            !phaseSetting ||
            !phaseSetting.phase2Enabled
        ) {

            const error =
                new Error(
                    "Phase 2 is currently closed"
                );

            error.status = 403;

            throw error;
        }

        // Application
        const application =
            await prisma.application.findUnique({
                where: {
                    studentId:
                        student.id,
                },
            });

        if (!application) {

            const error =
                new Error(
                    "Application not found"
                );

            error.status = 404;

            throw error;
        }

        // Phase 1 approval check
        // Use Workflow Service to check if submission is allowed
        workflowService.canSubmit(application, 2, phaseSetting);
        
        // Validation
        const errors =
            validatePhase2Submission(
                application.formData
            );

        // Check required documents
        const REQUIRED_DOCUMENTS = [
            "PHOTO",
            "SIGNATURE",
            "DOB_PROOF",
            "ANTI_RAGGING_DECLARATION",
            "DOMICILE_DOCUMENT",
            "FINAL_MARKSHEET",
        ];

        const documents = await prisma.document.findMany({
            where: { applicationId: application.id }
        });

        for (const reqDoc of REQUIRED_DOCUMENTS) {
            const found = documents.find(d => d.type === reqDoc);
            if (!found) {
                errors.push(`Document not uploaded: ${reqDoc}`);
            }
        }

        if (errors.length > 0) {

            const error =
                new Error(
                    errors.join(", ")
                );

            error.status = 400;

            error.errors = errors;

            throw error;
        }

        const updated =
            await prisma.application.update({
                where: {
                    id:
                        application.id,
                },

                data: {
                    status: workflowService.transitionStatus(application.status, "SUBMIT"),

                    phase: 2,

                    submittedAt:
                        new Date(),
                },
            });

        return updated;
    };