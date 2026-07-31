import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { CurrentUserContext, PermissionCode } from '../types/tenant';
import { ALL_PERMISSIONS, DEMO_TENANT_ID, DEMO_BRANCH_ID } from '../config/demoTenant';
import { loginApi } from '../api';

const STAFF_PERMISSIONS: PermissionCode[] = ALL_PERMISSIONS.filter(
  p => !p.startsWith('billing') && !p.startsWith('report') &&
       !p.startsWith('user')    && !p.startsWith('settings') &&
       p !== 'tenant.manage'
);

interface AuthContextType extends CurrentUserContext {
  isAuthenticated: boolean;
  isLoading: boolean;
  userEmail: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

function buildContext(user: { id: string; email: string; name: string; role: string }): CurrentUserContext {
  const isAdmin = user.role === 'admin';
  return {
    userId:      user.id as any,
    tenantId:    DEMO_TENANT_ID,
    branchId:    DEMO_BRANCH_ID,
    displayName: user.name,
    roleCode:    (isAdmin ? 'owner' : 'staff') as any,
    permissions: isAdmin ? ALL_PERMISSIONS : STAFF_PERMISSIONS,
    timezone:    'Asia/Kolkata',
    currency:    'INR',
  };
}

function decodeToken(token: string): { id: string; email: string; name: string; role: string } | null {
  try { return JSON.parse(atob(token.split('.')[1])); }
  catch { return null; }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser]           = useState<{ id: string; email: string; name: string; role: string } | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('crm_token');
    if (token) {
      const decoded = decodeToken(token);
      if (decoded?.id) setUser(decoded);
      else localStorage.removeItem('crm_token');
    }
    setIsLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
    const { token, user: u } = await loginApi(email, password);
    localStorage.setItem('crm_token', token);
    setUser(u);
  };

  const logout = () => {
    localStorage.removeItem('crm_token');
    setUser(null);
  };

  const ctx: AuthContextType = user
    ? { ...buildContext(user), isAuthenticated: true, isLoading, userEmail: user.email, login, logout }
    : {
        userId: '' as any, tenantId: DEMO_TENANT_ID, branchId: DEMO_BRANCH_ID,
        displayName: '', roleCode: 'staff' as any, permissions: [] as any,
        timezone: 'Asia/Kolkata', currency: 'INR',
        isAuthenticated: false, isLoading, userEmail: null, login, logout,
      };

  return <AuthContext.Provider value={ctx}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export function useCan(permission: PermissionCode): boolean {
  return useAuth().permissions.includes(permission);
}

export function useCanAny(permissions: PermissionCode[]): boolean {
  const { permissions: p } = useAuth();
  return permissions.some(x => p.includes(x));
}

export function useCanAll(permissions: PermissionCode[]): boolean {
  const { permissions: p } = useAuth();
  return permissions.every(x => p.includes(x));
}
