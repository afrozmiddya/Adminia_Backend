import { prisma } from "../../config/db.js";
import { AppError } from "../../utils/AppError.js";
import { createSystemLog } from "../../utils/systemLogs.js";

// ======================================
// GET SUBMITTED APPLICATIONS
// ======================================

export const getSubmittedApplicationsService =
    async (user) => {

        const applications =
            await prisma.application.findMany({
                where: {
                    ...(user.role !== "SUPER_ADMIN" && {
                        student: {
                            collegeId: user.collegeId,
                        },
                    }),
                    OR: [
                        { status: { not: "DRAFT" } },
                        { phase: { gt: 1 } }
                    ]
                },

                include: {
                    student: true,
                },

                orderBy: {
                    createdAt: "desc",
                },
            });

        return applications;
    };

// ======================================
// GET SINGLE APPLICATION
// ======================================

export const getSingleApplicationService =
    async (id, user) => {

        const application =
            await prisma.application.findFirst({
                where: {
                    id,

                    ...(user.role !== "SUPER_ADMIN" && {
                        student: {
                            collegeId: user.collegeId,
                        },
                    }),
                },

                include: {
                    student: true,
                    documents: true,
                },
            });

        if (!application) {
            throw new AppError(
                "Application not found",
                404
            );
        }

        return application;
    };

// ======================================
// APPROVE
// ======================================

export const approveApplicationService =
    async (id, user) => {

        const application =
            await prisma.application.findUnique({
                where: { id },

                include: {
                    student: true,
                },
            });

        if (!application) {

            throw new AppError(
                "Application not found",
                404
            );
        }

        // ==========================
        // COLLEGE ACCESS CHECK
        // ==========================

        if (
            user.role !== "SUPER_ADMIN" &&
            application.student.collegeId !==
            user.collegeId
        ) {

            throw new AppError(
                "Unauthorized access",
                403
            );
        }

        let updated;

        // ==================================
        // PHASE 1 APPROVAL
        // ==================================

        if (
            application.phase === 1
        ) {

            updated =
                await prisma.application.update({
                    where: { id },

                    data: {
                        phase: 2,

                        status: "DRAFT",

                        reviewedBy:
                            user.id,
                    },
                });
        }

        // ==================================
        // PHASE 2 APPROVAL
        // ==================================

        else if (
            application.phase === 2
        ) {
            // ==========================
            // REQUIRED DOCUMENTS
            // ==========================

            const REQUIRED_DOCUMENTS = [
                "PHOTO",
                "SIGNATURE",
                "DOB_PROOF",
                "ANTI_RAGGING_DECLARATION",
                "DOMICILE_DOCUMENT",
                "FINAL_MARKSHEET",
            ];

            // ==========================
            // FETCH DOCUMENTS
            // ==========================

            const documents =
                await prisma.document.findMany({
                    where: {
                        applicationId:
                            id,
                    },
                });

            // ==========================
            // CHECK DOCUMENTS
            // ==========================

            for (
                const requiredType
                of REQUIRED_DOCUMENTS
            ) {

                const found =
                    documents.find(
                        (doc) =>
                            doc.type ===
                            requiredType
                    );

                if (!found) {

                    throw new AppError(
                        `${requiredType} not uploaded`,
                        400
                    );
                }

                if (
                    found.status !== "VERIFIED"
                ) {
                    throw new AppError(
                        `${requiredType} is not verified`,
                        400

                    );
                }
            }

            updated =
                await prisma.application.update({
                    where: { id },

                    data: {
                        status: "COMPLETED",

                        reviewedBy:
                            user.id,
                    },
                });
        }

        await createSystemLog({

            activity: {

            action:
                "APPLICATION_APPROVED",

            description:
                "Application approved",

            userId:
                user.id,

            entity:
                "APPLICATION",

            entityId:
                application.id,

            meta: {
                phase:
                    application.phase,
            },
        },
        });

        return updated;
    };


// ======================================
// REJECT
// ======================================

export const rejectApplicationService =
    async (
        id,
        user,
        remarks
    ) => {
        const application =
            await prisma.application.findUnique({

                where: {
                    id,
                },

                include: {
                    student: true,
                },

            });

        if (!application) {

            throw new AppError(
                "Application not found.",
                404
            );

        }

        if (
            user.role !== "SUPER_ADMIN" &&
            application.student.collegeId !==
            user.collegeId
        ) {

            throw new AppError(
                "Unauthorized access.",
                403
            );

        }

        const updated =
            await prisma.application.update({
                where: {
                    id,
                },

                data: {
                    status: "REJECTED",

                    remarks,

                    reviewedBy:
                        user.id,
                },
            });

        await createSystemLog({

            activity: {
            action:
                "APPLICATION_REJECTED",

            description:
                "Application rejected",

            userId:
                user.id,

            entity:
                "APPLICATION",

            entityId: id,

            meta: {
                remarks,
            },
          },
        });


        return updated;
    };

// ======================================
// REQUEST CORRECTION
// ======================================

export const requestCorrectionService =
    async (
        id,
        user,
        remarks
    ) => {

        // ==================================
        // FIND APPLICATION
        // ==================================

        const application =
            await prisma.application.findUnique({

                where: {
                    id,
                },

                include: {

                    student: true,

                    documents: true,

                },

            });

        if (!application) {

            throw new AppError(
                "Application not found.",
                404
            );

        }

        // ==================================
        // COLLEGE ACCESS CHECK
        // ==================================

        if (
            user.role !== "SUPER_ADMIN" &&
            application.student.collegeId !==
            user.collegeId
        ) {

            throw new AppError(
                "Unauthorized access.",
                403
            );

        }

        // ==================================
        // ALREADY COMPLETED
        // ==================================

        if (
            application.status ===
            "COMPLETED"
        ) {

            throw new AppError(
                "Completed application cannot be modified.",
                400
            );

        }

        // ==================================
        // ALREADY REQUESTED
        // ==================================

        if (
            application.status ===
            "NEEDS_CORRECTION"
        ) {

            throw new AppError(
                "Correction has already been requested.",
                400
            );

        }

        // ==================================
        // REMARK REQUIRED
        // ==================================

        if (
            !remarks ||
            !remarks.trim()
        ) {

            throw new AppError(
                "Correction remark is required.",
                400
            );

        }

        // ==================================
        // UPDATE APPLICATION
        // ==================================

        const updated =
            await prisma.application.update({

                where: {
                    id,
                },

                data: {

                    status:
                        "NEEDS_CORRECTION",

                    remarks:
                        remarks.trim(),

                    reviewedBy:
                        user.id,

                },

            });

        // ==================================
        // ACTIVITY LOG
        // ==================================

        await createSystemLog({

            activity: {

            action:
                "CORRECTION_REQUESTED",

            description:
                "Correction requested for application.",

            userId:
                user.id,

            entity:
                "APPLICATION",

            entityId:
                application.id,

            meta: {

                phase:
                    application.phase,

                remarks:
                    remarks,

            },
        },

        });

        return updated;

    };