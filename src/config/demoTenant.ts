/**
 * Demo tenant configuration — Phase 0 fixture data.
 *
 * This file is the SINGLE SOURCE OF TRUTH for all demo IDs and tenant
 * configuration. Every other file that needs a tenant ID, branch ID, or
 * user ID must import the constants from here — never duplicate them.
 *
 * Phase 1: Replace with auth-token-derived tenant resolution.
 * Phase 2: Fetch tenant branding from the API on session start.
 */

import {
  Tenant,
  Branch,
  User,
  Role,
  CurrentUserContext,
  PermissionCode,
  TenantId,
  BranchId,
  UserId,
  RoleId,
} from '../types/tenant';

// ─── Stable ID constants ──────────────────────────────────────────────────────
// Import these wherever tenant/branch/user IDs are needed.
// Do not hard-code the string values anywhere else.
export const DEMO_TENANT_ID: TenantId = 'tenant_addit_demo';
export const DEMO_BRANCH_ID: BranchId = 'branch_hq';
export const DEMO_USER_ID:   UserId   = 'user_owner_demo';

const DEMO_ROLE_OWNER_ID: RoleId = 'role_owner_sys';

// ─── Complete permission set ──────────────────────────────────────────────────
// Exported so other fixtures (e.g. tests) can reference the full list.
export const ALL_PERMISSIONS: PermissionCode[] = [
  'student.read',   'student.create',   'student.update',   'student.delete',
  'lead.read',      'lead.create',      'lead.update',      'lead.delete',      'lead.assign',
  'course.read',    'course.create',    'course.update',    'course.delete',
  'batch.read',     'batch.create',     'batch.update',     'batch.delete',
  'billing.read',   'billing.create',   'billing.collect',
  'attendance.read','attendance.mark',
  'ai.use',
  'report.view',    'report.export',
  'user.read',      'user.manage',
  'settings.read',  'settings.manage',
  'tenant.manage',
];

// ─── System roles ─────────────────────────────────────────────────────────────
// isSystemRole = true → defined and maintained by the platform.
// Tenants cannot delete or rename system roles.
// Platform Super Admin is NOT included here — it is a platform-level
// concept separate from tenant role management.
export const SYSTEM_ROLES: Role[] = [
  {
    id: 'role_owner_sys',
    tenantId: null,
    name: 'Owner',
    code: 'owner',
    description: 'Full access to all modules, users, settings, and tenant configuration.',
    permissions: ALL_PERMISSIONS,
    isSystemRole: true,
    createdAt: '2026-01-01T00:00:00Z',
  },
  {
    id: 'role_director_sys',
    tenantId: null,
    name: 'Director',
    code: 'director',
    description: 'Full operational access. Cannot manage tenant subscription or platform settings.',
    permissions: ALL_PERMISSIONS.filter(p => p !== 'tenant.manage'),
    isSystemRole: true,
    createdAt: '2026-01-01T00:00:00Z',
  },
  {
    id: 'role_branch_manager_sys',
    tenantId: null,
    name: 'Branch Manager',
    code: 'branch_manager',
    description: 'Manages all operations within their assigned branch.',
    permissions: ALL_PERMISSIONS.filter(
      p => !['tenant.manage', 'user.manage', 'settings.manage'].includes(p)
    ),
    isSystemRole: true,
    createdAt: '2026-01-01T00:00:00Z',
  },
  {
    id: 'role_counsellor_sys',
    tenantId: null,
    name: 'Counsellor',
    code: 'counsellor',
    description: 'Manages leads, student enrolment, follow-ups, and fee collection.',
    permissions: [
      'student.read', 'student.create', 'student.update',
      'lead.read', 'lead.create', 'lead.update', 'lead.delete',
      'course.read', 'batch.read',
      'billing.read', 'billing.collect',
      'attendance.read',
      'ai.use',
    ],
    isSystemRole: true,
    createdAt: '2026-01-01T00:00:00Z',
  },
  {
    id: 'role_faculty_sys',
    tenantId: null,
    name: 'Faculty',
    code: 'faculty',
    description: 'Views assigned batches, marks attendance, and uses AI drafting tools.',
    permissions: [
      'student.read',
      'course.read', 'batch.read',
      'attendance.read', 'attendance.mark',
      'ai.use',
    ],
    isSystemRole: true,
    createdAt: '2026-01-01T00:00:00Z',
  },
  {
    id: 'role_accounts_sys',
    tenantId: null,
    name: 'Accounts',
    code: 'accounts',
    description: 'Full billing access and financial report export.',
    permissions: [
      'student.read',
      'billing.read', 'billing.create', 'billing.collect',
      'report.view', 'report.export',
    ],
    isSystemRole: true,
    createdAt: '2026-01-01T00:00:00Z',
  },
  {
    id: 'role_placement_sys',
    tenantId: null,
    name: 'Placement Officer',
    code: 'placement_officer',
    description: 'Manages placements and reviews student progression records.',
    permissions: [
      'student.read',
      'course.read',
      'report.view',
    ],
    isSystemRole: true,
    createdAt: '2026-01-01T00:00:00Z',
  },
  {
    id: 'role_readonly_sys',
    tenantId: null,
    name: 'Read Only',
    code: 'readonly',
    description: 'View-only access across all modules. Cannot create or modify records.',
    permissions: [
      'student.read', 'lead.read', 'course.read', 'batch.read',
      'billing.read', 'attendance.read', 'report.view',
    ],
    isSystemRole: true,
    createdAt: '2026-01-01T00:00:00Z',
  },
];

// ─── Demo tenant ──────────────────────────────────────────────────────────────
export const DEMO_TENANT: Tenant = {
  id: DEMO_TENANT_ID,
  name: 'AddIT Solutions',
  slug: 'addit-solutions',
  legalName: 'AddIT Solutions Private Limited',
  email: 'admin@addit.in',
  phone: '+91 99887 00001',
  timezone: 'Asia/Kolkata',
  currency: 'INR',
  subscriptionPlan: 'professional',
  subscriptionStatus: 'active',
  status: 'active',
  branding: {
    primaryColor: '#4F46E5',    // indigo-600 — also the default --tenant-primary CSS variable
    secondaryColor: '#E0E7FF',  // indigo-100 — also the default --tenant-secondary CSS variable
    supportEmail: 'support@addit.in',
    supportPhone: '+91 99887 00001',
    address: 'Hyderabad, Telangana, India',
    // Used by AI message generation as signature.
    // Production: derive from tenant record on the backend, not from client payload.
    emailFooter: 'The Academic Office, AddIT Solutions Private Limited',
  },
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-07-01T00:00:00Z',
};

// ─── Demo branch (Hyderabad HQ) ───────────────────────────────────────────────
export const DEMO_BRANCH: Branch = {
  id: DEMO_BRANCH_ID,
  tenantId: DEMO_TENANT_ID,
  name: 'Hyderabad HQ',
  code: 'HQ',
  email: 'hq@addit.in',
  phone: '+91 99887 00002',
  address: 'Hyderabad, Telangana, India',
  timezone: 'Asia/Kolkata',
  status: 'active',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-07-01T00:00:00Z',
};

// ─── Demo user (Owner) ────────────────────────────────────────────────────────
// Phase 0: static fixture. Phase 1: derived from JWT / session token.
export const DEMO_USER: User = {
  id: DEMO_USER_ID,
  tenantId: DEMO_TENANT_ID,
  branchId: null, // Owner operates across all branches
  firstName: 'Admin',
  lastName: 'Owner',
  email: 'owner@addit.in',
  roleId: DEMO_ROLE_OWNER_ID,
  roleCode: 'owner',
  permissions: ALL_PERMISSIONS,
  status: 'active',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-07-01T00:00:00Z',
};

// ─── Current user context ─────────────────────────────────────────────────────
// Matches the shape of CurrentUserContext in types/tenant.ts.
// Phase 1: This will be populated from the verified auth token, not hardcoded.
export const DEMO_USER_CONTEXT: CurrentUserContext = {
  userId:      DEMO_USER_ID,
  tenantId:    DEMO_TENANT_ID,
  branchId:    null,
  roleCode:    'owner',
  permissions: ALL_PERMISSIONS,
  displayName: 'Admin Owner',
  timezone:    'Asia/Kolkata',
  currency:    'INR',
};
