import test, { describe, it } from "node:test";
import assert from "node:assert";
import { workflowService } from "./workflow.service.js";
import { AppError } from "../utils/AppError.js";

describe("Workflow Service", () => {
  const mockPhaseSetting = {
    phase1Enabled: true,
    phase2Enabled: true,
  };

  const validApplication = {
    status: "DRAFT",
    phase: 2,
  };

  describe("canEdit", () => {
    it("should allow editing when in allowed status and phase is enabled", () => {
      assert.strictEqual(
        workflowService.canEdit(validApplication, 2, mockPhaseSetting),
        true
      );
    });

    it("should throw error if application is not in the target phase", () => {
      const app = { ...validApplication, phase: 1 };
      assert.throws(
        () => workflowService.canEdit(app, 2, mockPhaseSetting),
        AppError
      );
    });

    it("should throw error if application status is locked from editing", () => {
      const app = { ...validApplication, status: "SUBMITTED" };
      assert.throws(
        () => workflowService.canEdit(app, 2, mockPhaseSetting),
        AppError
      );
    });

    it("should throw error if target phase is disabled", () => {
      const setting = { ...mockPhaseSetting, phase2Enabled: false };
      assert.throws(
        () => workflowService.canEdit(validApplication, 2, setting),
        AppError
      );
    });
  });

  describe("transitionStatus", () => {
    it("should transition DRAFT to SUBMITTED via SUBMIT action", () => {
      assert.strictEqual(
        workflowService.transitionStatus("DRAFT", "SUBMIT"),
        "SUBMITTED"
      );
    });

    it("should transition SUBMITTED to UNDER_REVIEW via START_REVIEW action", () => {
      assert.strictEqual(
        workflowService.transitionStatus("SUBMITTED", "START_REVIEW"),
        "UNDER_REVIEW"
      );
    });

    it("should throw error for invalid transition", () => {
      assert.throws(
        () => workflowService.transitionStatus("DRAFT", "APPROVE"),
        AppError
      );
    });
  });
});
