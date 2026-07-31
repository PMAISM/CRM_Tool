/**
 * Data normalization utilities — Phase 0 migration layer.
 *
 * Purpose: When localStorage records were saved before Phase 0, they are
 * missing fields added to entity types (tenantId, branchId, actorUserId,
 * currentEnrollment, createdAt, updatedAt, and the "YYYY-MM" billing period).
 *
 * Each normalizeXxx() function accepts a potentially partial record (from
 * JSON.parse) and returns a fully typed, tenant-aware entity with safe defaults.
 *
 * IMPORTANT:
 * - These functions use `any` inputs deliberately. The entire point is to handle
 *   data whose shape is not guaranteed at runtime.
 * - Output is always fully typed.
 * - Failed normalization of a single record must not silently corrupt others.
 * - The caller is responsible for persisting migrated records back to storage.
 */

import { DEMO_TENANT_ID, DEMO_BRANCH_ID, DEMO_USER_ID } from '../config/demoTenant';
import { parseLegacyBillingPeriod, getCurrentBillingPeriodKey } from './billing';
import type {
  Student,
  Lead,
  Course,
  Batch,
  Invoice,
  AttendanceRecord,
  ActivityLog,
} from '../types';

const now = () => new Date().toISOString();

// ─── Students ─────────────────────────────────────────────────────────────────
export function normalizeStudent(raw: any): Student {
  return {
    id:                    raw.id           ?? '',
    tenantId:              raw.tenantId     ?? DEMO_TENANT_ID,
    branchId:              raw.branchId     ?? DEMO_BRANCH_ID,
    assignedCounsellorId:  raw.assignedCounsellorId,
    name:                  raw.name         ?? '',
    email:                 raw.email        ?? '',
    phone:                 raw.phone        ?? '',
    parentName:            raw.parentName   ?? '',
    parentPhone:           raw.parentPhone  ?? '',
    parentEmail:           raw.parentEmail,
    enrolledBatches:       Array.isArray(raw.enrolledBatches) ? raw.enrolledBatches : [],
    status:                raw.status       ?? 'Active',
    joinDate:              raw.joinDate     ?? now().split('T')[0],
    gradeOrClass:          raw.gradeOrClass ?? '',
    notes:                 raw.notes,
    createdAt:             raw.createdAt    ?? now(),
    updatedAt:             raw.updatedAt    ?? now(),
  };
}

// ─── Leads ────────────────────────────────────────────────────────────────────
export function normalizeLead(raw: any): Lead {
  return {
    id:                   raw.id                ?? '',
    tenantId:             raw.tenantId          ?? DEMO_TENANT_ID,
    branchId:             raw.branchId          ?? DEMO_BRANCH_ID,
    assignedCounsellorId: raw.assignedCounsellorId,
    name:                 raw.name              ?? '',
    email:                raw.email             ?? '',
    phone:                raw.phone             ?? '',
    courseOfInterest:     raw.courseOfInterest  ?? '',
    gradeOrClass:         raw.gradeOrClass      ?? '',
    status:               raw.status            ?? 'New',
    inquiryDate:          raw.inquiryDate       ?? now().split('T')[0],
    followUpNotes:        Array.isArray(raw.followUpNotes) ? raw.followUpNotes : [],
    nextFollowUpDate:     raw.nextFollowUpDate,
    rawInquiryText:       raw.rawInquiryText,
    createdAt:            raw.createdAt         ?? now(),
    updatedAt:            raw.updatedAt         ?? now(),
  };
}

// ─── Courses ──────────────────────────────────────────────────────────────────
// Courses are tenant-wide — no branchId required.
export function normalizeCourse(raw: any): Course {
  return {
    id:          raw.id          ?? '',
    tenantId:    raw.tenantId    ?? DEMO_TENANT_ID,
    name:        raw.name        ?? '',
    code:        raw.code        ?? '',
    duration:    raw.duration    ?? '',
    fees:        raw.fees        ?? 0,
    description: raw.description ?? '',
    syllabus:    Array.isArray(raw.syllabus) ? raw.syllabus : undefined,
    createdAt:   raw.createdAt   ?? now(),
    updatedAt:   raw.updatedAt   ?? now(),
  };
}

// ─── Batches ──────────────────────────────────────────────────────────────────
export function normalizeBatch(raw: any): Batch {
  return {
    id:          raw.id          ?? '',
    tenantId:    raw.tenantId    ?? DEMO_TENANT_ID,
    branchId:    raw.branchId    ?? DEMO_BRANCH_ID,
    courseId:    raw.courseId,
    name:        raw.name        ?? '',
    subject:     raw.subject     ?? '',
    tutor:       raw.tutor       ?? '',
    timings:     raw.timings     ?? '',
    maxCapacity: raw.maxCapacity ?? 0,
    daysOfWeek:  Array.isArray(raw.daysOfWeek) ? raw.daysOfWeek : [],
    status:      raw.status      ?? 'active',
    // NOTE: currentEnrollment is stored here as a display cache for the frontend.
    // Production systems must derive this transactionally from enrollment records
    // and never allow the frontend to set it independently without validation.
    currentEnrollment: raw.currentEnrollment ?? 0,
    createdAt:   raw.createdAt   ?? now(),
    updatedAt:   raw.updatedAt   ?? now(),
  };
}

// ─── Invoices ─────────────────────────────────────────────────────────────────
export function normalizeInvoice(raw: any): Invoice {
  // Migrate legacy billingPeriod display strings ("July 2026") → "YYYY-MM" keys.
  let billingPeriod: string = raw.billingPeriod ?? getCurrentBillingPeriodKey();
  if (billingPeriod && !/^\d{4}-\d{2}$/.test(billingPeriod)) {
    billingPeriod = parseLegacyBillingPeriod(billingPeriod) ?? getCurrentBillingPeriodKey();
  }

  return {
    id:            raw.id            ?? '',
    tenantId:      raw.tenantId      ?? DEMO_TENANT_ID,
    branchId:      raw.branchId      ?? DEMO_BRANCH_ID,
    studentId:     raw.studentId     ?? '',
    studentName:   raw.studentName   ?? '',
    amount:        raw.amount        ?? 0,
    dueDate:       raw.dueDate       ?? '',
    status:        raw.status        ?? 'Unpaid',
    paidAmount:    raw.paidAmount    ?? 0,
    paymentDate:   raw.paymentDate,
    billingPeriod,
    items:         Array.isArray(raw.items) ? raw.items : [],
    createdAt:     raw.createdAt     ?? now(),
    updatedAt:     raw.updatedAt     ?? now(),
  };
}

// ─── Attendance ───────────────────────────────────────────────────────────────
export function normalizeAttendance(raw: any): AttendanceRecord {
  return {
    id:             raw.id             ?? '',
    tenantId:       raw.tenantId       ?? DEMO_TENANT_ID,
    branchId:       raw.branchId       ?? DEMO_BRANCH_ID,
    date:           raw.date           ?? '',
    batchId:        raw.batchId        ?? '',
    attendanceMap:  typeof raw.attendanceMap === 'object' && raw.attendanceMap !== null
                      ? raw.attendanceMap
                      : {},
    createdAt:      raw.createdAt      ?? now(),
    updatedAt:      raw.updatedAt      ?? now(),
  };
}

const LEGACY_ACTOR_NAMES = new Set(['Academic Registrar', 'Admin Sarah', 'System Auto-Billing', 'System']);

// ─── Activity logs ────────────────────────────────────────────────────────────
export function normalizeActivityLog(raw: any): ActivityLog {
  const rawActor: string = raw.actor ?? '';
  const actor = LEGACY_ACTOR_NAMES.has(rawActor) ? 'Admin Owner' : (rawActor || 'Admin Owner');
  return {
    id:           raw.id           ?? '',
    tenantId:     raw.tenantId     ?? DEMO_TENANT_ID,
    actorUserId:  raw.actorUserId  ?? DEMO_USER_ID,
    type:         raw.type         ?? 'student',
    message:      raw.message      ?? '',
    timestamp:    raw.timestamp    ?? now(),
    actor,
    createdAt:    raw.createdAt    ?? now(),
    updatedAt:    raw.updatedAt    ?? now(),
  };
}

// ─── Generic batch normalizer ─────────────────────────────────────────────────
/**
 * Applies a normalizer to every item in an array.
 * Accepts any[] to handle JSON.parse output whose exact shape is unknown.
 * Failed individual normalizations are caught, logged, and skipped to avoid
 * one corrupt record poisoning the entire collection.
 */
export function normalizeAll<T>(
  items: any[],
  normalizer: (raw: any) => T,
  entityName: string
): T[] {
  const results: T[] = [];
  for (const raw of items) {
    try {
      results.push(normalizer(raw));
    } catch (err) {
      console.error(`[Migration] Failed to normalize ${entityName} record (id: ${raw?.id}):`, err);
      // Skip the corrupt record; do not halt the entire migration.
    }
  }
  return results;
}
