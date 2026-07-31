/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Core business entity types — Phase 0: multi-tenant aware.
 *
 * Every entity now carries:
 *   tenantId  — which institute owns this record
 *   createdAt — ISO 8601 timestamp
 *   updatedAt — ISO 8601 timestamp
 *
 * Operational entities that belong to a specific campus also carry:
 *   branchId  — which branch/campus this record belongs to
 *
 * Billing periods are stored as "YYYY-MM" keys (e.g. "2026-07"), never as
 * display strings like "July 2026". Use formatBillingPeriod() from
 * src/utils/billing.ts to render them in the UI.
 */

import type { TenantId, BranchId, UserId } from './types/tenant';

// ─── Student ──────────────────────────────────────────────────────────────────
export interface Student {
  id: string;
  tenantId: TenantId;
  branchId: BranchId;
  /** Optional counsellor assigned to this student. */
  assignedCounsellorId?: UserId;
  name: string;
  email: string;
  phone: string;
  parentName: string;
  parentPhone: string;
  parentEmail?: string;
  enrolledBatches: string[]; // Batch IDs
  status: 'Active' | 'Inactive';
  joinDate: string;
  gradeOrClass: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// ─── Lead ─────────────────────────────────────────────────────────────────────
export interface Lead {
  id: string;
  tenantId: TenantId;
  branchId: BranchId;
  /** Optional counsellor responsible for this lead. */
  assignedCounsellorId?: UserId;
  name: string;
  email: string;
  phone: string;
  courseOfInterest: string;
  gradeOrClass: string;
  status: 'New' | 'Contacted' | 'Demo Scheduled' | 'Enrolled' | 'Closed/Lost';
  inquiryDate: string;
  followUpNotes: string[];
  nextFollowUpDate?: string;
  rawInquiryText?: string;
  createdAt: string;
  updatedAt: string;
}

// ─── Course ───────────────────────────────────────────────────────────────────
// Courses are tenant-wide — no branchId required.
// Individual batches that run a course carry the branchId.
export interface Course {
  id: string;
  tenantId: TenantId;
  name: string;
  code: string;
  duration: string; // e.g. "24 Weeks"
  fees: number;
  description: string;
  syllabus?: string[];
  createdAt: string;
  updatedAt: string;
}

// ─── Batch ────────────────────────────────────────────────────────────────────
export type BatchStatus = 'active' | 'upcoming' | 'completed' | 'cancelled';

export interface Batch {
  id: string;
  tenantId: TenantId;
  branchId: BranchId;
  /** Reference to the Course this batch is running. */
  courseId?: string;
  name: string;
  subject: string;
  tutor: string;
  timings: string; // e.g. "4:00 PM - 5:30 PM"
  maxCapacity: number;
  /**
   * Frontend display cache for occupied seats.
   *
   * NOTE: In production this value must be derived transactionally from
   * enrollment records on the backend. The frontend must never update
   * currentEnrollment independently without backend validation.
   */
  currentEnrollment: number;
  daysOfWeek: string[]; // e.g. ["Mon", "Wed", "Fri"]
  status: BatchStatus;
  createdAt: string;
  updatedAt: string;
}

// ─── Attendance ───────────────────────────────────────────────────────────────
export interface AttendanceRecord {
  id: string;
  tenantId: TenantId;
  branchId: BranchId;
  date: string; // "YYYY-MM-DD"
  batchId: string;
  attendanceMap: { [studentId: string]: 'Present' | 'Absent' | 'Late' | 'Excused' };
  createdAt: string;
  updatedAt: string;
}

// ─── Invoice ──────────────────────────────────────────────────────────────────
export interface InvoiceItem {
  description: string;
  amount: number;
}

export interface Invoice {
  id: string;
  tenantId: TenantId;
  branchId: BranchId;
  studentId: string;
  studentName: string;
  amount: number;
  dueDate: string; // "YYYY-MM-DD"
  status: 'Paid' | 'Unpaid' | 'Partial';
  paidAmount: number;
  paymentDate?: string;
  /**
   * Billing period in "YYYY-MM" format (e.g. "2026-07").
   * Use formatBillingPeriod() from utils/billing.ts to render as "July 2026".
   * Never store or compare using the display string.
   */
  billingPeriod: string;
  items: InvoiceItem[];
  createdAt: string;
  updatedAt: string;
}

// ─── Activity log ─────────────────────────────────────────────────────────────
export interface ActivityLog {
  id: string;
  tenantId: TenantId;
  /** Links the log entry to the authenticated user who performed the action. */
  actorUserId?: UserId;
  type: 'student' | 'lead' | 'fee' | 'batch' | 'attendance' | 'ai';
  message: string;
  timestamp: string;
  /** Display name of the actor — for human-readable log rendering only. */
  actor: string;
  createdAt: string;
  updatedAt: string;
}

// ─── Form / create input types ────────────────────────────────────────────────
// These types represent what a form component submits to a handler.
// The application layer (App.tsx) injects infrastructure fields
// (tenantId, branchId, id, timestamps) before persisting.
//
// Using named types here avoids repeating long Omit<...> expressions across
// every component interface and handler signature.

/** Fields excluded from every form submission — injected by the app layer. */
type _InfraFields = 'tenantId' | 'branchId' | 'createdAt' | 'updatedAt';

export type StudentCreateInput = Omit<Student,
  'id' | 'joinDate' | _InfraFields | 'assignedCounsellorId'
>;

export type LeadCreateInput = Omit<Lead,
  'id' | 'inquiryDate' | _InfraFields | 'assignedCounsellorId'
>;

export type CourseCreateInput = Omit<Course,
  'id' | 'tenantId' | 'createdAt' | 'updatedAt'
>;

export type BatchCreateInput = Omit<Batch,
  'id' | _InfraFields | 'currentEnrollment' | 'status'
>;

export type InvoiceCreateInput = Omit<Invoice,
  'id' | _InfraFields
>;
