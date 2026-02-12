import type { ValidationReport, ValidationCheck } from '@forgeflow/schemas';
import type { ValidationSlice, SliceCreator } from '../types';

export const createValidationSlice: SliceCreator<ValidationSlice> = (set) => ({
  // ---- State ----
  validationReport: null,
  validationChecks: [],
  isValidating: false,
  validationError: null,

  // ---- Actions ----

  setValidationReport: (report: ValidationReport) =>
    set(() => ({
      validationReport: { ...report },
      validationChecks: report.checks.map((c) => ({ ...c })),
      isValidating: false,
      validationError: null,
    })),

  setValidationChecks: (checks: ValidationCheck[]) =>
    set(() => ({
      validationChecks: checks.map((c) => ({ ...c })),
    })),

  setIsValidating: (running: boolean) =>
    set(() => ({
      isValidating: running,
      ...(running ? { validationError: null } : {}),
    })),

  setValidationError: (error: string | null) =>
    set(() => ({
      validationError: error,
      isValidating: false,
    })),

  clearValidation: () =>
    set(() => ({
      validationReport: null,
      validationChecks: [],
      isValidating: false,
      validationError: null,
    })),
});
