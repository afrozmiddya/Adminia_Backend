import { prisma } from "../../config/db.js";

import merge from "deepmerge";

import {
  validatePhase1Submission,
} from "../../validations/application.validation.js";

import {
  ALLOWED_PHASE1_KEYS,
} from "../../constants/application.constants.js";

import { AppError } from "../../utils/AppError.js";
// =======================================
// GET APPLICATION
// =======================================

export const getMyApplicationService =
  async (userId) => {

    const student =
      await prisma.student.findFirst({
        where: {
          userId,
          isActive: true,
        },
      });

    if (!student) {

      throw new AppError(
        "Student not found",
        404
      );
    }

    let application =
      await prisma.application.findUnique({
        where: {
          studentId: student.id,
        },
        include: { documents: true }
      });

    // Create draft if missing
    if (!application) {

      application =
        await prisma.application.create({
          data: {
            studentId:
              student.id,

            status:
              "DRAFT",

            phase: 1,

            formData: {
              phase1: {
                admissionDetails: {},
                personalInformation: {},
                identityCitizenship: {},
              },
            },
          },
        });
    }

    return application;
  };

// =======================================
// SAVE DRAFT
// =======================================

export const saveDraftService =
  async (userId, formData) => {

    const student =
      await prisma.student.findFirst({
        where: {
          userId,
          isActive: true,
        },
      });

    if (!student) {

      throw new AppError(
        "Student not found",
        404
      );
    }

    // Phase validation
    const phaseSetting =
      await prisma.phaseSetting.findUnique({
        where: {
          collegeId:
            student.collegeId,
        },
      });

    if (
      !phaseSetting ||
      !phaseSetting.phase1Enabled
    ) {
      throw new AppError(
        "Phase 1 is currently closed",
        403
      );
    }

    let application =
      await prisma.application.findUnique({
        where: {
          studentId:
            student.id,
        },
      });

    // Create draft
    if (!application) {

      application =
        await prisma.application.create({
          data: {
            studentId:
              student.id,

            status:
              "DRAFT",

            phase: 1,

            formData,
          },
        });

      return application;
    }

    // Lock after submit
    const LOCKED_STATUSES = [
      "SUBMITTED",
      "APPROVED",
      "REJECTED",
    ];

    if (
      LOCKED_STATUSES.includes(
        application.status
      )
    ) {
      throw new AppError(
        "Application already submitted",
        409
      );
    }
    
    // Validate allowed sections
    const incomingSections =
      Object.keys(
        formData?.phase1 || {}
      );

    for (const section of incomingSections) {

      if (
        !ALLOWED_PHASE1_KEYS.includes(
          section
        )
      ) {
        throw new AppError(
          `Invalid section: ${section}`,
          400
        );
      }
    }

    // Secure deep merge
    const mergedData =
      merge(
        application.formData || {},
        formData
      );

    application =
      await prisma.application.update({
        where: {
          id: application.id,
        },

        data: {
          formData:mergedData,
        },
      });

    return application;
  };

// =======================================
// SUBMIT APPLICATION
// =======================================

export const submitApplicationService =
  async (userId) => {

    const student =
      await prisma.student.findFirst({
        where: {
          userId,
          isActive: true,
        },
      });

    if (!student) {

      throw new AppError(
        "Student not found",
        404
      );
    }

    // Phase validation
    const phaseSetting =
      await prisma.phaseSetting.findUnique({
        where: {
          collegeId:
            student.collegeId,
        },
      });

    if (
      !phaseSetting ||
      !phaseSetting.phase1Enabled
    ) {
      throw new AppError(
        "Phase 1 is currently closed",
        403
      );
    }

    const application =
      await prisma.application.findUnique({
        where: {
          studentId:
            student.id,
        },
      });

    if (!application) {
      throw new AppError(
        "Application not found",
        404
      );
    }

    // Prevent resubmit
    if (
      ["SUBMITTED", "APPROVED", "REJECTED"]
        .includes(application.status)
    ) {
      throw new AppError(
        "Application already finalized",
        409
      );
    }

    // Final validation
    const errors =
      validatePhase1Submission(
        application.formData
      );

    if (errors.length > 0) {
      throw new AppError(
        "Validation failed",
        400,
        errors
      );
    }

    // Final submit
    const updatedApplication =
      await prisma.application.update({
        where: {
          id: application.id,
        },

        data: {
          status:
            "SUBMITTED",

          submittedAt:
            new Date(),
        },
      });

    return updatedApplication;
  };