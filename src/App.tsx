/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Users,
  BookOpen,
  IndianRupee,
  TrendingUp,
  Sparkles,
  LayoutDashboard,
  Menu,
  X,
  GraduationCap,
  Calendar,
  Search,
  Bell,
  ChevronDown,
  LogOut,
  Settings,
  HelpCircle,
} from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────────────────
import {
  Student, Lead, Batch, AttendanceRecord, Invoice, ActivityLog, Course,
  StudentCreateInput, LeadCreateInput, CourseCreateInput, BatchCreateInput,
  InvoiceCreateInput,
} from './types';

// ─── Config & context ─────────────────────────────────────────────────────────
import { DEMO_USER_ID } from './config/demoTenant';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { TenantProvider, useTenant } from './contexts/TenantContext';

// ─── API client ───────────────────────────────────────────────────────────────
import {
  studentsApi, leadsApi, coursesApi, batchesApi,
  invoicesApi, attendanceApi, activitiesApi,
} from './api';

// ─── UI components ────────────────────────────────────────────────────────────
import { ToastProvider } from './components/Toast';
import Login            from './components/Login';
import Dashboard         from './components/Dashboard';
import StudentDirectory  from './components/StudentDirectory';
import LeadsTracker      from './components/LeadsTracker';
import BatchesScheduler  from './components/BatchesScheduler';
import CoursesManager    from './components/CoursesManager';
import FeesBilling       from './components/FeesBilling';
import AICenter          from './components/AICenter';

// ─── Sidebar navigation groups ────────────────────────────────────────────────
const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    ],
  },
  {
    label: 'People',
    items: [
      { id: 'students', label: 'Students',      icon: Users },
      { id: 'leads',    label: 'Pipeline',       icon: TrendingUp },
    ],
  },
  {
    label: 'Academics',
    items: [
      { id: 'courses', label: 'Courses',  icon: BookOpen },
      { id: 'batches', label: 'Batches',  icon: Calendar },
    ],
  },
  {
    label: 'Operations',
    items: [
      { id: 'billing', label: 'Fees & Billing', icon: IndianRupee },
    ],
  },
  {
    label: 'Tools',
    items: [
      { id: 'ai', label: 'AI Center', icon: Sparkles },
    ],
  },
];

// ─── AppContent ───────────────────────────────────────────────────────────────
function AppContent() {
  const auth       = useAuth();
  const { tenant, currentBranch } = useTenant();

  // ─── Auth gate ────────────────────────────────────────────────────────────
  if (auth.isLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-[#f8f7f5]">
        <div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }
  if (!auth.isAuthenticated) return <Login />;

  const isAdmin = auth.permissions.includes('billing.read');

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab]           = useState<string>('dashboard');
  const [loading, setLoading]               = useState(true);

  // Search state
  const [searchOpen,  setSearchOpen]  = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);

  const [students,   setStudents]   = useState<Student[]>([]);
  const [leads,      setLeads]      = useState<Lead[]>([]);
  const [batches,    setBatches]    = useState<Batch[]>([]);
  const [courses,    setCourses]    = useState<Course[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [invoices,   setInvoices]   = useState<Invoice[]>([]);
  const [activities, setActivities] = useState<ActivityLog[]>([]);

  // ─── Keyboard shortcut: Cmd/Ctrl + K ────────────────────────────────────
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setSearchOpen(true);
        setTimeout(() => searchRef.current?.focus(), 50);
      }
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setSearchQuery('');
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, []);

  // ─── Initial data load ────────────────────────────────────────────────────
  useEffect(() => {
    setLoading(true);
    Promise.all([
      studentsApi.list(),
      leadsApi.list(),
      coursesApi.list(),
      batchesApi.list(),
      invoicesApi.list(),
      attendanceApi.list(),
      activitiesApi.list(),
    ])
      .then(([s, l, c, b, i, a, ac]) => {
        setStudents(s);
        setLeads(l);
        setCourses(c);
        setBatches(b);
        setInvoices(i);
        setAttendance(a);
        setActivities(ac);
      })
      .catch(err => console.error('[Init] Failed to load data:', err))
      .finally(() => setLoading(false));
  }, []);

  // ─── Activity logger ──────────────────────────────────────────────────────
  const logActivity = useCallback((message: string, type: ActivityLog['type']) => {
    const now = new Date().toISOString();
    const log: Omit<ActivityLog, 'createdAt' | 'updatedAt'> = {
      id:          `act-${Date.now()}`,
      tenantId:    auth.tenantId,
      actorUserId: auth.userId,
      type,
      message,
      timestamp:   now,
      actor:       auth.displayName,
    };
    activitiesApi.create(log)
      .then(saved => setActivities(prev => [saved, ...prev]))
      .catch(err => console.error('[logActivity]', err));
  }, [auth]);

  // ─── Student handlers ─────────────────────────────────────────────────────
  const handleAddStudent = async (data: StudentCreateInput) => {
    const s = await studentsApi.create(data);
    setStudents(prev => [s, ...prev]);
  };

  const handleEditStudent = async (student: Student) => {
    const s = await studentsApi.update(student);
    setStudents(prev => prev.map(x => x.id === s.id ? s : x));
  };

  const handleDeleteStudent = async (id: string) => {
    const s = await studentsApi.deactivate(id);
    setStudents(prev => prev.map(x => x.id === s.id ? s : x));
  };

  // ─── Lead handlers ────────────────────────────────────────────────────────
  const handleAddLead = async (data: LeadCreateInput) => {
    const l = await leadsApi.create(data);
    setLeads(prev => [l, ...prev]);
  };

  const handleUpdateLeadStatus = async (leadId: string, status: Lead['status']) => {
    const lead = leads.find(l => l.id === leadId);
    if (!lead) return;
    const l = await leadsApi.update({ ...lead, status });
    setLeads(prev => prev.map(x => x.id === l.id ? l : x));
    logActivity(`${l.name} moved to ${status}`, 'lead');
  };

  const handleAddFollowUpNote = async (leadId: string, note: string) => {
    const lead = leads.find(l => l.id === leadId);
    if (!lead) return;
    const l = await leadsApi.update({ ...lead, followUpNotes: [...lead.followUpNotes, note] });
    setLeads(prev => prev.map(x => x.id === l.id ? l : x));
    logActivity(`Follow-up logged for ${l.name}: "${note.substring(0, 30)}…"`, 'lead');
  };

  const handleDeleteLead = async (leadId: string) => {
    await leadsApi.delete(leadId);
    setLeads(prev => prev.filter(l => l.id !== leadId));
  };

  const handleEnrollLead = async (lead: Lead, batchId: string) => {
    const result = await leadsApi.enroll(lead.id, batchId);
    setStudents(prev => [result.student, ...prev]);
    setLeads(prev => prev.map(l => l.id === result.lead.id ? result.lead : l));
    if (result.invoice) setInvoices(prev => [result.invoice, ...prev]);
    if (result.batch)   setBatches(prev => prev.map(b => b.id === result.batch!.id ? result.batch! : b));
    activitiesApi.list().then(setActivities).catch(() => {});
  };

  // ─── Batch handlers ───────────────────────────────────────────────────────
  const handleAddBatch = async (data: BatchCreateInput) => {
    const b = await batchesApi.create(data);
    setBatches(prev => [b, ...prev]);
    logActivity(`New batch created: ${b.name}`, 'batch');
  };

  const handleDeleteBatch = async (id: string) => {
    const b = batches.find(x => x.id === id);
    await batchesApi.delete(id);
    setBatches(prev => prev.filter(x => x.id !== id));
    if (b) logActivity(`Batch discontinued: ${b.name}`, 'batch');
  };

  // ─── Course handlers ──────────────────────────────────────────────────────
  const handleAddCourse = async (data: CourseCreateInput) => {
    const c = await coursesApi.create(data);
    setCourses(prev => [c, ...prev]);
    logActivity(`Course added: ${c.name} (${c.code})`, 'batch');
  };

  const handleEditCourse = async (course: Course) => {
    const c = await coursesApi.update(course);
    setCourses(prev => prev.map(x => x.id === c.id ? c : x));
    logActivity(`Course updated: ${c.name}`, 'batch');
  };

  const handleDeleteCourse = async (id: string) => {
    await coursesApi.delete(id);
    setCourses(prev => prev.filter(c => c.id !== id));
    batchesApi.list().then(setBatches).catch(() => {});
    logActivity('Course removed from catalog. Linked batches unlinked.', 'batch');
  };

  // ─── Attendance handlers ──────────────────────────────────────────────────
  const handleMarkAttendance = async (
    batchId: string,
    date: string,
    map: { [studentId: string]: 'Present' | 'Absent' | 'Late' | 'Excused' }
  ) => {
    const record = await attendanceApi.upsert(batchId, date, map);
    setAttendance(prev => {
      const idx = prev.findIndex(r => r.date === date && r.batchId === batchId);
      return idx > -1 ? prev.map((r, i) => i === idx ? record : r) : [...prev, record];
    });
  };

  // ─── Invoice handlers ─────────────────────────────────────────────────────
  const handleAddInvoice = async (data: InvoiceCreateInput) => {
    const inv = await invoicesApi.create(data);
    setInvoices(prev => [inv, ...prev]);
    logActivity(`Invoice issued: ${inv.id} for ${inv.studentName}`, 'fee');
  };

  const handleRecordPayment = async (invoiceId: string, amount: number) => {
    const inv = await invoicesApi.recordPayment(invoiceId, amount);
    setInvoices(prev => prev.map(x => x.id === inv.id ? inv : x));
  };

  // ─── Navigation ───────────────────────────────────────────────────────────
  const navigate = (tab: string) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    setSearchOpen(false);
    setSearchQuery('');
  };

  // ─── Badge counts ─────────────────────────────────────────────────────────
  const pipelineBadge = leads.filter(l => l.status === 'New').length;
  const billingBadge  = invoices.filter(inv => inv.status !== 'Paid').length;

  // ─── Global search results ────────────────────────────────────────────────
  const q = searchQuery.toLowerCase().trim();
  const searchResults = q.length < 2 ? [] : [
    ...students.filter(s => s.name.toLowerCase().includes(q) || s.phone.includes(q))
      .slice(0, 4)
      .map(s => ({ type: 'student' as const, id: s.id, label: s.name, sub: s.phone, nav: 'students' })),
    ...leads.filter(l => l.name.toLowerCase().includes(q) || l.phone.includes(q))
      .slice(0, 3)
      .map(l => ({ type: 'lead' as const, id: l.id, label: l.name, sub: l.status, nav: 'leads' })),
    ...invoices.filter(inv => inv.studentName.toLowerCase().includes(q))
      .slice(0, 2)
      .map(inv => ({ type: 'invoice' as const, id: inv.id, label: inv.studentName, sub: `Invoice · ${inv.status}`, nav: 'billing' })),
  ];

  // ─── Loading screen ───────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-[#f8f7f5]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-stone-400 font-medium">Loading {tenant.name}…</p>
        </div>
      </div>
    );
  }

  // ─── Render ───────────────────────────────────────────────────────────────
  return (
    <ToastProvider>
      <div className="flex h-screen overflow-hidden bg-[#f8f7f5] text-stone-800 font-sans selection:bg-indigo-100 selection:text-indigo-900">

        {/* Mobile overlay */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 bg-black/30 z-20 md:hidden"
            onClick={() => setMobileMenuOpen(false)} />
        )}

        {/* ── Sidebar ──────────────────────────────────────────────────── */}
        <aside
          className={`
            fixed md:static inset-y-0 left-0 z-30
            w-56 shrink-0 bg-white border-r border-stone-200
            flex flex-col transition-transform duration-200
            ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
          `}
        >
          {/* Logo / Brand */}
          <div
            className="flex items-center gap-2.5 px-4 py-4 border-b border-stone-100 cursor-pointer shrink-0"
            onClick={() => navigate('dashboard')}
          >
            <div className="p-2 rounded-lg text-white shrink-0"
              style={{ backgroundColor: 'var(--tenant-primary)' }}>
              <GraduationCap className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="font-bold text-xs text-stone-900 tracking-tight block leading-tight truncate">
                {tenant.name}
              </span>
              <span className="text-[10px] text-stone-400 font-medium block">
                Institution CRM
              </span>
            </div>
          </div>

          {/* Nav groups */}
          <nav className="flex-1 px-3 py-3 overflow-y-auto space-y-4">
            {NAV_GROUPS.map(group => {
              const visibleItems = group.items.filter(item =>
                item.id === 'billing' ? isAdmin : true
              );
              if (visibleItems.length === 0) return null;
              return (
              <div key={group.label}>
                <p className="px-3 mb-1 text-[9px] font-bold uppercase tracking-widest text-stone-400">
                  {group.label}
                </p>
                <div className="space-y-0.5">
                  {visibleItems.map(item => {
                    const Icon   = item.icon;
                    const active = activeTab === item.id;
                    const badge  = item.id === 'leads' ? pipelineBadge : item.id === 'billing' ? billingBadge : 0;
                    return (
                      <button
                        key={item.id}
                        onClick={() => navigate(item.id)}
                        aria-current={active ? 'page' : undefined}
                        className={`
                          flex items-center gap-2.5 w-full px-3 py-2 rounded-lg text-xs font-medium
                          transition-all cursor-pointer text-left
                          ${active
                            ? 'bg-stone-950 text-white'
                            : 'text-stone-500 hover:bg-stone-50 hover:text-stone-800'}
                        `}
                      >
                        <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-indigo-400' : 'text-stone-400'}`} />
                        <span className="flex-1">{item.label}</span>
                        {badge > 0 && (
                          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center ${
                            active ? 'bg-white/20 text-white' : 'bg-rose-100 text-rose-600'
                          }`}>
                            {badge > 99 ? '99+' : badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
              );
            })}
          </nav>

          {/* Bottom: Branch + User */}
          <div className="shrink-0 border-t border-stone-100">
            {/* Branch */}
            <div className="px-4 py-2.5 border-b border-stone-100">
              <p className="text-[9px] font-bold uppercase tracking-widest text-stone-400 mb-0.5">Branch</p>
              <p className="text-xs font-semibold text-stone-700 truncate">{currentBranch.name}</p>
              <p className="text-[10px] text-stone-400 truncate">{currentBranch.address}</p>
            </div>
            {/* User profile */}
            <div className="px-4 py-3 flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-full bg-indigo-600 flex items-center justify-center shrink-0">
                <span className="text-white text-[10px] font-bold">
                  {auth.displayName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-stone-800 truncate">{auth.displayName}</p>
                <p className="text-[10px] text-stone-400 capitalize">{auth.roleCode.replace('_', ' ')}</p>
              </div>
              <button
                onClick={auth.logout}
                title="Sign out"
                className="p-1.5 hover:bg-rose-50 hover:text-rose-600 text-stone-400 rounded-lg transition-colors shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </aside>

        {/* ── Main content area ─────────────────────────────────────────── */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

          {/* Mobile top bar */}
          <div className="md:hidden flex items-center gap-3 px-4 py-3 bg-white border-b border-stone-200 shrink-0">
            <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-1.5 hover:bg-stone-100 rounded-lg text-stone-600"
              aria-label="Toggle menu">
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-md text-white"
                style={{ backgroundColor: 'var(--tenant-primary)' }}>
                <GraduationCap className="w-3.5 h-3.5" />
              </div>
              <span className="font-bold text-xs text-stone-900">{tenant.name}</span>
            </div>
            <div className="flex-1" />
            <button onClick={() => { setSearchOpen(true); setTimeout(() => searchRef.current?.focus(), 50); }}
              className="p-1.5 hover:bg-stone-100 rounded-lg text-stone-500" aria-label="Search">
              <Search className="w-4 h-4" />
            </button>
          </div>

          {/* Desktop top bar */}
          <div className="hidden md:flex items-center gap-4 px-6 py-3 bg-white border-b border-stone-200 shrink-0">
            {/* Search */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-stone-400 pointer-events-none" />
              <input
                ref={searchRef}
                type="text"
                value={searchQuery}
                onChange={e => { setSearchQuery(e.target.value); setSearchOpen(true); }}
                onFocus={() => setSearchOpen(true)}
                placeholder="Search students, leads, invoices…"
                className="w-full pl-9 pr-16 py-2 text-xs bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 placeholder:text-stone-400 text-stone-700"
              />
              <kbd className="absolute right-3 top-1/2 -translate-y-1/2 text-[9px] font-semibold text-stone-400 bg-stone-100 border border-stone-200 px-1.5 py-0.5 rounded hidden sm:block">
                ⌘K
              </kbd>
              {/* Search results dropdown */}
              {searchOpen && searchQuery.length >= 2 && (
                <div className="absolute top-full left-0 mt-1.5 w-full bg-white border border-stone-200 rounded-xl shadow-lg z-50 overflow-hidden">
                  {searchResults.length === 0 ? (
                    <div className="px-4 py-3 text-xs text-stone-400">No results for "{searchQuery}"</div>
                  ) : (
                    <div className="py-1">
                      {searchResults.map(r => (
                        <button key={`${r.type}-${r.id}`}
                          onClick={() => navigate(r.nav)}
                          className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-stone-50 text-left cursor-pointer">
                          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase ${
                            r.type === 'student' ? 'bg-blue-100 text-blue-600' :
                            r.type === 'lead'    ? 'bg-violet-100 text-violet-600' :
                                                   'bg-emerald-100 text-emerald-600'
                          }`}>{r.type}</span>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-stone-800 truncate">{r.label}</p>
                            <p className="text-[10px] text-stone-400 truncate">{r.sub}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right side icons */}
            <div className="flex items-center gap-1.5 ml-auto">
              <button className="relative p-2 hover:bg-stone-100 rounded-lg text-stone-500 transition-colors cursor-pointer"
                aria-label="Notifications">
                <Bell className="w-4 h-4" />
                {(pipelineBadge + billingBadge) > 0 && (
                  <span className="absolute top-1 right-1 w-2 h-2 bg-rose-500 rounded-full" />
                )}
              </button>
              <button className="p-2 hover:bg-stone-100 rounded-lg text-stone-500 transition-colors cursor-pointer"
                aria-label="Help">
                <HelpCircle className="w-4 h-4" />
              </button>
              <div className="w-px h-5 bg-stone-200 mx-1" />
              <div className="flex items-center gap-2 px-2 py-1.5 hover:bg-stone-100 rounded-lg cursor-pointer transition-colors">
                <div className="w-6 h-6 rounded-full bg-indigo-600 flex items-center justify-center shrink-0">
                  <span className="text-white text-[9px] font-bold">
                    {auth.displayName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                  </span>
                </div>
                <div className="hidden lg:block min-w-0">
                  <p className="text-xs font-semibold text-stone-800 leading-none">{auth.displayName}</p>
                  <p className="text-[10px] text-stone-400 capitalize mt-0.5">{auth.roleCode.replace('_', ' ')}</p>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-stone-400 hidden lg:block" />
              </div>
            </div>
          </div>

          {/* Search backdrop (close on click outside) */}
          {searchOpen && (
            <div className="fixed inset-0 z-40" onClick={() => { setSearchOpen(false); setSearchQuery(''); }} />
          )}

          {/* ── Page content ────────────────────────────────────────────── */}
          <main className="flex-1 overflow-y-auto px-4 md:px-6 py-6 md:py-8 max-w-[1400px] w-full mx-auto">
            {activeTab === 'dashboard' && (
              <Dashboard
                students={students}
                leads={leads}
                batches={batches}
                invoices={invoices}
                activities={activities}
                onNavigate={navigate}
                onQuickAddStudent={() => navigate('students')}
                onQuickAddLead={() => navigate('leads')}
                onQuickCollectFee={() => navigate('billing')}
                isAdmin={isAdmin}
              />
            )}
            {activeTab === 'students' && (
              <StudentDirectory
                students={students}
                batches={batches}
                attendance={attendance}
                invoices={invoices}
                onAddStudent={handleAddStudent}
                onEditStudent={handleEditStudent}
                onDeleteStudent={handleDeleteStudent}
                onMarkAttendance={handleMarkAttendance}
              />
            )}
            {activeTab === 'leads' && (
              <LeadsTracker
                leads={leads}
                batches={batches}
                onAddLead={handleAddLead}
                onUpdateLeadStatus={handleUpdateLeadStatus}
                onAddFollowUpNote={handleAddFollowUpNote}
                onEnrollLead={handleEnrollLead}
                onDeleteLead={handleDeleteLead}
              />
            )}
            {activeTab === 'courses' && (
              <CoursesManager
                courses={courses}
                students={students}
                batches={batches}
                onAddCourse={handleAddCourse}
                onEditCourse={handleEditCourse}
                onDeleteCourse={handleDeleteCourse}
              />
            )}
            {activeTab === 'batches' && (
              <BatchesScheduler
                batches={batches}
                students={students}
                courses={courses}
                onAddBatch={handleAddBatch}
                onDeleteBatch={handleDeleteBatch}
              />
            )}
            {activeTab === 'billing' && (
              <FeesBilling
                invoices={invoices}
                students={students}
                onAddInvoice={handleAddInvoice}
                onRecordPayment={handleRecordPayment}
              />
            )}
            {activeTab === 'ai' && (
              <AICenter
                students={students}
                batches={batches}
                attendance={attendance}
                onLogActivity={logActivity}
              />
            )}
          </main>
        </div>
      </div>
    </ToastProvider>
  );
}

// ─── Root app — provider shell ────────────────────────────────────────────────
export default function App() {
  return (
    <AuthProvider>
      <TenantProvider>
        <AppContent />
      </TenantProvider>
    </AuthProvider>
  );
}
