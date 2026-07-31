/**
 * Thin fetch client for the CRM backend API.
 * All functions return the parsed JSON body or throw on HTTP error.
 */

import type {
  Student, Lead, Course, Batch, AttendanceRecord, Invoice, ActivityLog,
  StudentCreateInput, LeadCreateInput, CourseCreateInput, BatchCreateInput,
  InvoiceCreateInput,
} from './types';

const BASE = '/api/crm';

function getToken() { return localStorage.getItem('crm_token'); }

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const token = getToken();
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...init,
  });
  if (res.status === 401) {
    localStorage.removeItem('crm_token');
    window.location.reload();
    throw new Error('Session expired');
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error ?? `HTTP ${res.status}`);
  }
  return res.json();
}

export async function loginApi(email: string, password: string) {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? 'Login failed');
  return data as { token: string; user: { id: string; email: string; name: string; role: string } };
}

const get  = <T>(url: string)              => request<T>(url);
const post = <T>(url: string, body: unknown) => request<T>(url, { method: 'POST',   body: JSON.stringify(body) });
const put  = <T>(url: string, body: unknown) => request<T>(url, { method: 'PUT',    body: JSON.stringify(body) });
const patch = <T>(url: string, body: unknown) => request<T>(url, { method: 'PATCH', body: JSON.stringify(body) });
const del  = <T>(url: string)              => request<T>(url, { method: 'DELETE' });

// ─── Students ─────────────────────────────────────────────────────────────────
export const studentsApi = {
  list:       ()                              => get<Student[]>(`${BASE}/students`),
  create:     (data: StudentCreateInput)      => post<Student>(`${BASE}/students`, data),
  update:     (student: Student)              => put<Student>(`${BASE}/students/${student.id}`, student),
  deactivate: (id: string)                    => del<Student>(`${BASE}/students/${id}`),
};

// ─── Leads ────────────────────────────────────────────────────────────────────
export const leadsApi = {
  list:   ()             => get<Lead[]>(`${BASE}/leads`),
  create: (data: LeadCreateInput) => post<Lead>(`${BASE}/leads`, data),
  update: (lead: Lead)   => put<Lead>(`${BASE}/leads/${lead.id}`, lead),
  delete: (id: string)   => del<{ id: string }>(`${BASE}/leads/${id}`),
  enroll: (leadId: string, batchId: string) =>
    post<{ student: Student; lead: Lead; invoice: Invoice; batch: Batch }>(
      `${BASE}/leads/${leadId}/enroll`, { batchId }
    ),
};

// ─── Courses ──────────────────────────────────────────────────────────────────
export const coursesApi = {
  list:   ()                         => get<Course[]>(`${BASE}/courses`),
  create: (data: CourseCreateInput)  => post<Course>(`${BASE}/courses`, data),
  update: (course: Course)           => put<Course>(`${BASE}/courses/${course.id}`, course),
  delete: (id: string)               => del<{ id: string }>(`${BASE}/courses/${id}`),
};

// ─── Batches ──────────────────────────────────────────────────────────────────
export const batchesApi = {
  list:   ()                        => get<Batch[]>(`${BASE}/batches`),
  create: (data: BatchCreateInput)  => post<Batch>(`${BASE}/batches`, data),
  update: (batch: Batch)            => put<Batch>(`${BASE}/batches/${batch.id}`, batch),
  delete: (id: string)              => del<{ id: string }>(`${BASE}/batches/${id}`),
};

// ─── Invoices ─────────────────────────────────────────────────────────────────
export const invoicesApi = {
  list:          ()                          => get<Invoice[]>(`${BASE}/invoices`),
  create:        (data: InvoiceCreateInput)  => post<Invoice>(`${BASE}/invoices`, data),
  recordPayment: (id: string, amount: number) =>
    patch<Invoice>(`${BASE}/invoices/${id}/payment`, { amount }),
};

// ─── Attendance ───────────────────────────────────────────────────────────────
export const attendanceApi = {
  list:   () => get<AttendanceRecord[]>(`${BASE}/attendance`),
  upsert: (batchId: string, date: string, attendanceMap: Record<string, string>) =>
    post<AttendanceRecord>(`${BASE}/attendance`, { batchId, date, attendanceMap }),
};

// ─── Activity logs ────────────────────────────────────────────────────────────
export const activitiesApi = {
  list:   () => get<ActivityLog[]>(`${BASE}/activities`),
  create: (log: Omit<ActivityLog, 'createdAt' | 'updatedAt'>) =>
    post<ActivityLog>(`${BASE}/activities`, log),
};
