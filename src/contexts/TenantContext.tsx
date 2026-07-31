/**
 * Tenant context — Phase 0.
 *
 * Provides the active tenant's configuration and current branch to the
 * entire component tree. Components should call useTenant() to access
 * branding, name, currency, and timezone rather than importing constants
 * or hard-coding institution-specific strings.
 *
 * Phase 0: Seeded with static demo fixtures.
 * Phase 1: Tenant data is fetched from the API using the tenantId from
 *           AuthContext immediately after authentication.
 *
 * Provider order in the app:
 *   <AuthProvider>           ← resolves who the user is
 *     <TenantProvider>       ← resolves which tenant they belong to
 *       <AppContent />
 *     </TenantProvider>
 *   </AuthProvider>
 */

import React, { createContext, useContext, useEffect, ReactNode } from 'react';
import { Tenant, Branch } from '../types/tenant';
import { DEMO_TENANT, DEMO_BRANCH } from '../config/demoTenant';

// ─── Context shape ────────────────────────────────────────────────────────────
interface TenantContextValue {
  tenant: Tenant;
  currentBranch: Branch;
}

const TenantContext = createContext<TenantContextValue>({
  tenant:        DEMO_TENANT,
  currentBranch: DEMO_BRANCH,
});

// ─── Provider ─────────────────────────────────────────────────────────────────
interface TenantProviderProps {
  children: ReactNode;
  /**
   * Optional overrides for testing or multi-tenant Phase 1 use.
   * When not provided, demo fixtures are used.
   */
  tenant?: Tenant;
  currentBranch?: Branch;
}

export function TenantProvider({
  children,
  tenant        = DEMO_TENANT,
  currentBranch = DEMO_BRANCH,
}: TenantProviderProps) {
  // Apply tenant branding as CSS custom properties.
  // Custom colors must be applied via CSS variables — never via dynamic
  // Tailwind class names, which get purged from the production bundle.
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--tenant-primary',   tenant.branding.primaryColor);
    root.style.setProperty('--tenant-secondary', tenant.branding.secondaryColor);
  }, [tenant.branding.primaryColor, tenant.branding.secondaryColor]);

  return (
    <TenantContext.Provider value={{ tenant, currentBranch }}>
      {children}
    </TenantContext.Provider>
  );
}

// ─── Hook ─────────────────────────────────────────────────────────────────────
/**
 * Returns the active tenant configuration and current branch.
 *
 * Use tenant.name, tenant.legalName, tenant.branding, tenant.currency, etc.
 * Never import DEMO_TENANT directly inside UI components — always go through
 * this hook so white-label deployments work without component changes.
 */
export function useTenant(): TenantContextValue {
  return useContext(TenantContext);
}
