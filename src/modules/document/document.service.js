import {prisma} from "../../config/db.js";
import storage from "../../services/storage/index.js";
import {isLocalOnly,STORAGE_MODE,} from "../../config/storage.config.js";
import {DOCUMENT_TYPES,DOCUMENT_STATUS,EDITABLE_APPLICATION_STATUS,} from "./document.constants.js";
import { buildDocumentSummary }from "./document.helper.js";
import { AppError }from "../../utils/AppError.js";
import { createSystemLog } from "../../utils/systemLogs.js";
import { AUDIT_ACTION, AUDIT_MODULE } from "../../constants/audit.constants.js";
import fs from "fs";
import { ZipArchive } from "archiver";

export const uploadDocumentService = async (
    userId,
    file,
    type,
    user,
    requestContext
) => {  // Step 1 : Find the logged-in student's profile
    const student = await prisma.student.findUnique({

        where: {
            userId,
        },

        include: {
            applications: true,
        },

    });

    // Student account not linked
    if (!student) {

        throw new AppError(
            "Student profile not found.",
            404
        );

    }

    // Temporary response for testing
    // Step 2 : Find student's application

    const application = student.applications[0];

    if (!application) {

        throw new AppError(
            "No application found for this student.",
            404
        );

    }

    if (!application.isActive) {

        throw new AppError(
            "Application is inactive.",
            400
        );

    }


    // Step 3 : Check application status

    if (
        !EDITABLE_APPLICATION_STATUS.includes(
            application.status
        )
    ) {

        throw new AppError(
            `Documents cannot be uploaded when application status is ${application.status}.`,
            400
        );

    }

    // Step 4 : Validate document type
    if (
        !Object.values(DOCUMENT_TYPES).includes(type)
    ) {

        throw new AppError(
            "Invalid document type.",
            400
        );

    }


    // Step 5 : Check whether this document already exists

    if (!file) {

        throw new AppError(
            "Document file is required.",
            400
        );

    }

    const existingDocument =
        await prisma.document.findUnique({

            where: {

                applicationId_type: {

                    applicationId: application.id,

                    type,

                },

            },

        });

    // Step 6 : Upload new file


    let uploadedFile;

    try {

        uploadedFile =
            await storage.upload(file);

        // Local Only Mode

        if (isLocalOnly) {

            return {

                success: true,

                mode: STORAGE_MODE,

                message:
                    "Local Only Mode: File uploaded successfully. Database save skipped.",

                uploadedFile,

            };

        }

        const document =
            await prisma.document.upsert({

                where: {

                    applicationId_type: {

                        applicationId: application.id,

                        type,

                    },

                },

                update: {

                    url: uploadedFile.url,

                    fileName: uploadedFile.fileName,

                    mimeType: uploadedFile.mimeType,

                    fileSize: uploadedFile.size,

                    status: 
                    DOCUMENT_STATUS.PENDING, 
                    remark: null,

                },

                create: {

                    applicationId: application.id,

                    type,

                    url: uploadedFile.url,

                    fileName: uploadedFile.fileName,

                    mimeType: uploadedFile.mimeType,

                    fileSize: uploadedFile.size,

                },

            });
        // Delete old file only after successful DB update

        if (existingDocument?.url) {

            await storage.delete(
                existingDocument.url
            );

        }

        await createSystemLog({

            activity: {

                action: existingDocument
                    ? "DOCUMENT_REUPLOADED"
                    : "DOCUMENT_UPLOADED",

                description: existingDocument
                    ? `${type} re-uploaded`
                    : `${type} uploaded`,

                userId: user.id,

                entity: "DOCUMENT",

                entityId: document.id,

                meta: {

                    applicationId: application.id,

                    documentType: type,

                },

            },

            audit: {

                action: existingDocument
                    ? AUDIT_ACTION.REUPLOAD
                    : AUDIT_ACTION.UPLOAD,

                module: AUDIT_MODULE.DOCUMENT,

                entity: "DOCUMENT",

                entityId: document.id,

                user,

                oldData: existingDocument
                    ? {
                        status: existingDocument.status,
                        fileName: existingDocument.fileName,
                        type: existingDocument.type,
                        url: existingDocument.url,
                    }
                    : null,

                newData: {
                    status: document.status,
                    fileName: document.fileName,
                    type: document.type,
                    url: document.url,
                },

                description: existingDocument
                    ? `${type} re-uploaded`
                    : `${type} uploaded`,

                requestContext,

            },

        });

        return document;

    } catch (error) {

        // Remove newly uploaded file if database update failed

        if (uploadedFile?.url) {

            await storage.delete(
                uploadedFile.url
            );

        }

        throw error;

    }
 };

export const getMyDocumentsService = async (
    userId
) => {

    // Step 1 : Find student

    const student =
        await prisma.student.findUnique({

            where: {
                userId,
            },

            include: {
                applications: true,
            },

        });

    if (!student) {

        throw new AppError(
            "Student profile not found.",
            404
        );

    }

    // Step 2 : Get application

    const application =
        student.applications[0];

    if (!application) {

        throw new AppError(
            "Application not found.",
            404
        );

    }

    // Temporary response

    // Step 3 : Fetch uploaded documents

    const documents =
        await prisma.document.findMany({

            where: {

                applicationId:
                    application.id,

            },

            orderBy: {

                uploadedAt: "desc",

            },

        });

    // Temporary response

    return {

        application,

        documents,

    };

};

export const getApplicationDocumentsService = async (
    applicationId,
    user
) => {

    // ==========================================
    // Find application with student
    // ==========================================

    const application =
        await prisma.application.findFirst({

            where: {
                id: applicationId,
            },

            include: {

                student: true,

                documents: {

                    orderBy: {
                        uploadedAt: "asc",
                    },

                },

            },

        });

    if (!application) {

        throw new AppError(
            "Application not found.",
            404
        );

    }

    // ==========================================
    // College access check
    // ==========================================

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

    // ==========================================
    // Build summary
    // ==========================================

    const summary =
        buildDocumentSummary(
            application.documents
        );

    // ==========================================
    // Return response
    // ==========================================

    return {

        application: {

            id:
                application.id,

            applicationNumber:
                application.applicationNumber,

            phase:
                application.phase,

            status:
                application.status,

        },

        documents:
            application.documents,

        summary,

    };

};

export const verifyDocumentService = async (
    documentId,
    user,
    requestContext
) => {

    // ==========================================
    // Find document
    // ==========================================

    const document =
        await prisma.document.findUnique({

            where: {
                id: documentId,
            },

            include: {

                application: {

                    include: {

                        student: true,

                    },

                },

            },

        });

    if (!document) {

        throw new AppError(
            "Document not found.",
            404
        );

    }

    // ==========================================
    // College Access Check
    // ==========================================

    if (
        user.role !== "SUPER_ADMIN" &&
        document.application.student.collegeId !==
        user.collegeId
    ) {

        throw new AppError(
            "Unauthorized access.",
            403
        );

    }

    // ==========================================
    // Already Verified
    // ==========================================

    if (
        document.status === DOCUMENT_STATUS.VERIFIED
    ) {

        throw new AppError(
            "Document is already verified.",
            400
        );

    }

    // ==========================================
    // Update Document
    // ==========================================

    const updated =
        await prisma.document.update({

            where: {
                id: documentId,
            },

            data: {

                status:
                    DOCUMENT_STATUS.VERIFIED,

                reviewedBy:
                    user.id,

                reviewedAt:
                    new Date(),

                remark:
                    null,

            },

        });

    // ==========================================
    // Activity Log
    // ==========================================

    await createSystemLog({

        activity: {

            action: "DOCUMENT_VERIFIED",

            description: `${document.type} verified`,

            userId: user.id,

            entity: "DOCUMENT",

            entityId: document.id,

            meta: {

                applicationId: document.applicationId,

                documentType: document.type,

            },

        },

        audit: {

            action: AUDIT_ACTION.VERIFY,

            module: AUDIT_MODULE.DOCUMENT,

            entity: "DOCUMENT",

            entityId: document.id,

            user,

            oldData: {
                status: document.status,
                reviewedBy: document.reviewedBy,
                reviewedAt: document.reviewedAt,
                remark: document.remark,
            },

            newData: {
                status: DOCUMENT_STATUS.VERIFIED,
                reviewedBy: user.id,
                reviewedAt: new Date(),
                remark: null,
            },

            description: `${document.type} verified`,

            requestContext,

        },

    });

    return updated;

};

export const rejectDocumentService = async (
    documentId,
    user,
    remark,
    requestContext
) => {

    // ==========================================
    // Validate Remark
    // ==========================================

    if (
        !remark ||
        !remark.trim()
    ) {

        throw new AppError(
            "Rejection remark is required.",
            400
        );

    }

    // ==========================================
    // Find Document
    // ==========================================

    const document =
        await prisma.document.findUnique({

            where: {
                id: documentId,
            },

            include: {

                application: {

                    include: {

                        student: true,

                    },

                },

            },

        });

    if (!document) {

        throw new AppError(
            "Document not found.",
            404
        );

    }

    // ==========================================
    // College Access Check
    // ==========================================

    if (
        user.role !== "SUPER_ADMIN" &&
        document.application.student.collegeId !==
        user.collegeId
    ) {

        throw new AppError(
            "Unauthorized access.",
            403
        );

    }

    // ==========================================
    // Already Rejected
    // ==========================================

    if (
        document.status === DOCUMENT_STATUS.REJECTED
    ) {

        throw new AppError(
            "Document is already rejected.",
            400
        );

    }

    // ==========================================
    // Update Document
    // ==========================================

    const updated =
        await prisma.document.update({

            where: {
                id: documentId,
            },

            data: {

                status:
                    DOCUMENT_STATUS.REJECTED,

                reviewedBy:
                    user.id,

                reviewedAt:
                    new Date(),

                remark:
                    remark.trim(),

            },

        });

    // ==========================================
    // Activity Log
    // ==========================================

    await createSystemLog({

        activity: {

            action: "DOCUMENT_REJECTED",

            description: `${document.type} rejected`,

            userId: user.id,

            entity: "DOCUMENT",

            entityId: document.id,

            meta: {

                applicationId: document.applicationId,

                documentType: document.type,

                remark,

            },

        },

        audit: {

            action: AUDIT_ACTION.REJECT,

            module: AUDIT_MODULE.DOCUMENT,

            entity: "DOCUMENT",

            entityId: document.id,

            user,

            oldData: {
                status: document.status,
                reviewedBy: document.reviewedBy,
                reviewedAt: document.reviewedAt,
                remark: document.remark,
            },

            newData: {
                status: DOCUMENT_STATUS.REJECTED,
                reviewedBy: user.id,
                reviewedAt: new Date(),
                remark,
            },

            description: `${document.type} rejected`,

            requestContext,

        },

    });

    return updated;

};

export const getAllCollegeDocumentsService = async (user) => {
    const whereClause = user.role === "SUPER_ADMIN" ? {} : { collegeId: user.collegeId };

    const students = await prisma.student.findMany({
        where: whereClause,
        include: {
            applications: {
                include: { documents: true }
            }
        },
        orderBy: { createdAt: 'desc' }
    });

    return students.map(s => {
        const app = s.applications[0];
        const docs = app?.documents || [];
        const getStatus = (type) => docs.find(d => d.type === type)?.status || 'Pending';
        const getUrl = (type) => docs.find(d => d.type === type)?.url || null;
        
        // Capitalize only first letter of status to match frontend ("Verified", "Pending", "Rejected")
        const formatStatus = (type) => {
            let st = getStatus(type);
            if (!st) return 'Pending';
            return st.charAt(0).toUpperCase() + st.slice(1).toLowerCase();
        };

        return {
            id: s.id,
            student: s.fullName,
            course: s.course,
            photo: formatStatus('PHOTO'),
            signature: formatStatus('SIGNATURE'),
            dobProof: formatStatus('DOB_PROOF'),
            antiRagging: formatStatus('ANTI_RAGGING_DECLARATION'),
            domicile: formatStatus('DOMICILE_DOCUMENT'),
            finalMarksheet: formatStatus('FINAL_MARKSHEET'),
            documentUrls: {
                photo: getUrl('PHOTO'),
                signature: getUrl('SIGNATURE'),
                dobProof: getUrl('DOB_PROOF'),
                antiRagging: getUrl('ANTI_RAGGING_DECLARATION'),
                domicile: getUrl('DOMICILE_DOCUMENT'),
                finalMarksheet: getUrl('FINAL_MARKSHEET')
            },
            applicationId: app?.id
        };
    });
};

export const downloadStudentDocumentsService = async (studentId, user, res) => {
    const student = await prisma.student.findUnique({
        where: { id: studentId },
        include: {
            applications: {
                include: { documents: true }
            }
        }
    });

    if (!student || (user.role !== "SUPER_ADMIN" && student.collegeId !== user.collegeId)) {
        throw new AppError("Student not found or unauthorized", 404);
    }

    const app = student.applications[0];
    if (!app || !app.documents || app.documents.length === 0) {
        throw new AppError("No documents found for this student", 404);
    }
    
    const validDocs = app.documents.filter(d => d.url);
    if (validDocs.length === 0) {
        throw new AppError("No valid documents found for this student", 404);
    }

    res.attachment(`${student.fullName.replace(/\s+/g, '_')}_documents.zip`);
    const archive = new ZipArchive({ zlib: { level: 9 } });
    archive.pipe(res);

    for (const doc of app.documents) {
        if (doc.url) {
            try {
                const response = await fetch(doc.url);
                if (response.ok) {
                    const buffer = await response.arrayBuffer();
                    const ext = doc.url.split('.').pop().split('?')[0] || 'pdf';
                    archive.append(Buffer.from(buffer), { name: `${doc.type}.${ext}` });
                }
            } catch (err) {
                console.error(`Failed to fetch ${doc.url}`, err);
            }
        }
    }

    await archive.finalize();
};

export const downloadBulkDocumentsService = async (courses, user, res) => {
    const whereClause = user.role === "SUPER_ADMIN" ? {} : { collegeId: user.collegeId };
    if (courses && courses.length > 0) {
        whereClause.course = { in: courses };
    }

    const students = await prisma.student.findMany({
        where: whereClause,
        include: {
            applications: {
                include: { documents: true }
            }
        }
    });

    // Check if there are any documents to download across all students
    let hasValidDocs = false;
    for (const student of students) {
        const app = student.applications[0];
        if (app && app.documents) {
            if (app.documents.some(d => d.url)) {
                hasValidDocs = true;
                break;
            }
        }
    }
    
    if (!hasValidDocs) {
        throw new AppError("No valid documents found to download", 404);
    }

    res.attachment('bulk_documents.zip');
    const archive = new ZipArchive({ zlib: { level: 9 } });
    archive.pipe(res);

    for (const student of students) {
        const app = student.applications[0];
        if (app && app.documents && app.documents.length > 0) {
            // Diagram structure: {Year/Section} -> {Course Name} -> {Student ID_Name}
            const yearStr = student.year ? student.year.toString() : 'Unknown_Year';
            const courseStr = student.course ? student.course.replace(/[\/\\]/g, '_') : 'Unknown_Course';
            const studentStr = `${student.id}_${student.fullName.replace(/[\/\\]/g, '_')}`;
            const folderPath = `${yearStr}/${courseStr}/${studentStr}`;

            for (const doc of app.documents) {
                if (doc.url) {
                    try {
                        const response = await fetch(doc.url);
                        if (response.ok) {
                            const buffer = await response.arrayBuffer();
                            const ext = doc.url.split('.').pop().split('?')[0] || 'pdf';
                            archive.append(Buffer.from(buffer), { name: `${folderPath}/${doc.type}.${ext}` });
                        }
                    } catch (err) {
                        console.error(`Failed to fetch ${doc.url}`, err);
                    }
                }
            }
        }
    }

    await archive.finalize();
};