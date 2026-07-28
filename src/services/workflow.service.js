import { AppError } from "../utils/AppError.js";

const APPLICATION_STATUSES = {
  DRAFT: "DRAFT",
  SUBMITTED: "SUBMITTED",
  UNDER_REVIEW: "UNDER_REVIEW",
  NEEDS_CORRECTION: "NEEDS_CORRECTION",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
};

const ALLOWED_EDIT_STATUSES = [
  APPLICATION_STATUSES.DRAFT,
  APPLICATION_STATUSES.NEEDS_CORRECTION,
];

class WorkflowService {
  /**
   * Validates if the student can edit the application in the given phase.
   */
  canEdit(application, targetPhase, phaseSetting) {
    if (!application) {
      throw new AppError("Application not found", 404);
    }
    if (!phaseSetting) {
      throw new AppError("Phase settings not found", 404);
    }
    
    // Check if phase is enabled
    if (targetPhase === 1 && !phaseSetting.phase1Enabled) {
      throw new AppError("Phase 1 is currently closed", 403);
    }
    if (targetPhase === 2 && !phaseSetting.phase2Enabled) {
      throw new AppError("Phase 2 is currently closed", 403);
    }

    // Check application phase matches
    if (application.phase !== targetPhase) {
      throw new AppError(`Application is currently in phase ${application.phase}, cannot edit phase ${targetPhase}`, 403);
    }

    // Check status locks
    if (!ALLOWED_EDIT_STATUSES.includes(application.status)) {
      throw new AppError(`Application cannot be edited in its current status: ${application.status}`, 403);
    }

    return true;
  }

  /**
   * Validates if the student can submit the application in the given phase.
   */
  canSubmit(application, targetPhase, phaseSetting) {
    // Submission rules are currently the same as edit rules before actual submission
    return this.canEdit(application, targetPhase, phaseSetting);
  }

  /**
   * Transitions the application to a new status securely.
   */
  transitionStatus(currentStatus, action) {
    const transitions = {
      SUBMIT: {
        from: [APPLICATION_STATUSES.DRAFT, APPLICATION_STATUSES.NEEDS_CORRECTION],
        to: APPLICATION_STATUSES.SUBMITTED,
      },
      START_REVIEW: {
        from: [APPLICATION_STATUSES.SUBMITTED],
        to: APPLICATION_STATUSES.UNDER_REVIEW,
      },
      REQUEST_CORRECTION: {
        from: [APPLICATION_STATUSES.UNDER_REVIEW, APPLICATION_STATUSES.SUBMITTED],
        to: APPLICATION_STATUSES.NEEDS_CORRECTION,
      },
      APPROVE: {
        from: [APPLICATION_STATUSES.UNDER_REVIEW, APPLICATION_STATUSES.SUBMITTED],
        to: APPLICATION_STATUSES.APPROVED,
      },
      REJECT: {
        from: [APPLICATION_STATUSES.UNDER_REVIEW, APPLICATION_STATUSES.SUBMITTED],
        to: APPLICATION_STATUSES.REJECTED,
      },
    };

    const transition = transitions[action];
    if (!transition) {
      throw new AppError(`Invalid workflow action: ${action}`, 400);
    }

    if (!transition.from.includes(currentStatus)) {
      throw new AppError(`Invalid state transition from ${currentStatus} via ${action}`, 403);
    }

    return transition.to;
  }
}

export const workflowService = new WorkflowService();
