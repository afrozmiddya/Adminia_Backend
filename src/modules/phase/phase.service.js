import { prisma } from "../../config/db.js";

// Get phase status
export const getPhaseStatusService =
  async (collegeId) => {

    let phaseSetting =
      await prisma.phaseSetting.findUnique({
        where: { collegeId },
      });

    // Create default settings if missing
    if (!phaseSetting) {

      phaseSetting =
        await prisma.phaseSetting.create({
          data: {
            collegeId,
          },
        });
    }

    // Dynamic check for deadlines
    let updated = false;
    const now = new Date();

    if (phaseSetting.phase1Enabled && phaseSetting.phase1Deadline && now > phaseSetting.phase1Deadline) {
      phaseSetting.phase1Enabled = false;
      updated = true;
    }

    if (phaseSetting.phase2Enabled && phaseSetting.phase2Deadline && now > phaseSetting.phase2Deadline) {
      phaseSetting.phase2Enabled = false;
      updated = true;
    }

    if (updated) {
      phaseSetting = await prisma.phaseSetting.update({
        where: { collegeId },
        data: {
          phase1Enabled: phaseSetting.phase1Enabled,
          phase2Enabled: phaseSetting.phase2Enabled
        }
      });
    }

    return phaseSetting;
  };

// Update phase settings
export const updatePhaseService =
  async (collegeId, data) => {

    let phaseSetting =
      await prisma.phaseSetting.findUnique({
        where: { collegeId },
      });

    // Create if missing
    if (!phaseSetting) {

      phaseSetting =
        await prisma.phaseSetting.create({
          data: {
            collegeId,
            ...data,
          },
        });

      return phaseSetting;
    }

    // Update existing
    phaseSetting =
      await prisma.phaseSetting.update({
        where: { collegeId },

        data,
      });

    return phaseSetting;
  };