/**
 * Multi-tenant domain types.
 *
 * These types define the structural boundaries of the platform.
 * Every business entity must carry a tenantId. Every operational
 * entity that belongs to a specific campus must also carry a branchId.
 *
 * ID types are plain strings at runtime. The type aliases exist to make
 * function signatures self-documenting and to flag cross-tenant mistakes
 * at the call site, not as runtime wrapper objects.
 */

// ─── Opaque ID aliases ────────────────────────────────────────────────────────
export type TenantId = string;
export type BranchId = string;
export type UserId   = string;
export type RoleId   = string;

// ─── Permission codes ─────────────────────────────────────────────────────────
// Extend this union whenever a new capability is introduced.
// Never compare against raw role names in components — use useCan().
export type PermissionCode =
  // Students
  | 'student.read'
  | 'student.create'
  | 'student.update'
  | 'student.delete'
  // Leads
  | 'lead.read'
  | 'lead.create'
  | 'lead.update'
  | 'lead.delete'
  | 'lead.assign'
  // Courses
  | 'course.read'
  | 'course.create'
  | 'course.update'
  | 'course.delete'
  // Batches
  | 'batch.read'
  | 'batch.create'
  | 'batch.update'
  | 'batch.delete'
  // Billing
  | 'billing.read'
  | 'billing.create'
  | 'billing.collect'
  // Attendance
  | 'attendance.read'
  | 'attendance.mark'
  // AI features
  | 'ai.use'
  // Reports
  | 'report.view'
  | 'report.export'
  // User management
  | 'user.read'
  | 'user.manage'
  // Settings
  | 'settings.read'
  | 'settings.manage'
  // Tenant administration
  | 'tenant.manage';

// ─── Role codes ───────────────────────────────────────────────────────────────
// These are tenant-level roles only.
// Platform Super Admin is intentionally excluded — it is a platform-level
// concept managed outside the tenant permission system.
export type RoleCode =
  | 'owner'
  | 'director'
  | 'branch_manager'
  | 'counsellor'
  | 'faculty'
  | 'accounts'
  | 'placement_officer'
  | 'readonly';

// ─── Role ─────────────────────────────────────────────────────────────────────
export interface Role {
  id: RoleId;
  /** null = platform-defined system role, not editable per tenant. */
  tenantId: TenantId | null;
  name: string;
  code: RoleCode;
  description: string;
  permissions: PermissionCode[];
  /** System roles are defined by the platform and cannot be deleted. */
  isSystemRole: boolean;
  createdAt: string;
}

// ─── Tenant branding ──────────────────────────────────────────────────────────
// Consumed by TenantContext and applied as CSS variables — do NOT generate
// dynamic Tailwind class names from these values (Tailwind purges unused classes).
// Use: style={{ color: "var(--tenant-primary)" }}
export interface TenantBranding {
  logoUrl?: string;
  faviconUrl?: string;
  /** Hex color, e.g. "#4F46E5". Applied as CSS var(--tenant-primary). */
  primaryColor: string;
  /** Hex color, e.g. "#E0E7FF". Applied as CSS var(--tenant-secondary). */
  secondaryColor: string;
  supportEmail?: string;
  supportPhone?: string;
  address?: string;
  /** Used as AI message signature footer. */
  emailFooter?: string;
  certificateTemplateId?: string;
}

// ─── Tenant ───────────────────────────────────────────────────────────────────
export type SubscriptionPlan   = 'free' | 'starter' | 'professional' | 'enterprise';
export type SubscriptionStatus = 'active' | 'trialing' | 'past_due' | 'cancelled';
export type TenantStatus       = 'active' | 'suspended' | 'onboarding';

export interface Tenant {
  id: TenantId;
  /** Display name shown in sidebar and emails, e.g. "AddIT Solutions". */
  name: string;
  /** URL-safe slug, e.g. "addit-solutions". Used for subdomain routing. */
  slug: string;
  /** Full legal entity name for receipts and AI signatures. */
  legalName: string;
  email: string;
  phone: string;
  /** IANA timezone identifier, e.g. "Asia/Kolkata". */
  timezone: string;
  /** ISO 4217 currency code, e.g. "INR". */
  currency: string;
  subscriptionPlan: SubscriptionPlan;
  subscriptionStatus: SubscriptionStatus;
  status: TenantStatus;
  branding: TenantBranding;
  createdAt: string;
  updatedAt: string;
}

// ─── Branch ───────────────────────────────────────────────────────────────────
export type BranchStatus = 'active' | 'inactive';

export interface Branch {
  id: BranchId;
  tenantId: TenantId;
  name: string;
  /** Short campus code, e.g. "HQ", "BLR-01". */
  code: string;
  email?: string;
  phone?: string;
  address?: string;
  /** Overrides tenant timezone when campus is in a different city. */
  timezone?: string;
  status: BranchStatus;
  createdAt: string;
  updatedAt: string;
}

// ─── User ─────────────────────────────────────────────────────────────────────
export type UserStatus = 'active' | 'inactive' | 'invited';

export interface User {
  id: UserId;
  tenantId: TenantId;
  /** null = access to all branches (owner / director). */
  branchId: BranchId | null;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  roleId: RoleId;
  roleCode: RoleCode;
  permissions: PermissionCode[];
  status: UserStatus;
  lastLoginAt?: string;
  createdAt: string;
  updatedAt: string;
}

// ─── Current user context ─────────────────────────────────────────────────────
// This is the shape resolved from the authenticated session and made available
// via AuthContext throughout the application.
//
// IMPORTANT: On the backend, this context MUST be derived from the verified JWT
// or session token — never from values supplied by the client request body.
// The server resolves tenantId, branchId, roleCode, and permissions from the
// authenticated identity, not from frontend-supplied parameters.
export interface CurrentUserContext {
  userId: UserId;
  tenantId: TenantId;
  /** null when user operates across all branches (owner / director). */
  branchId: BranchId | null;
  roleCode: RoleCode;
  permissions: PermissionCode[];
  /** Pre-formatted for display, e.g. "Ravi Ravella". */
  displayName: string;
  timezone: string;
  currency: string;
}
