import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import {
  Users, BookOpen, IndianRupee, TrendingUp, TrendingDown,
  UserPlus, AlertCircle, CheckCircle, Clock,
  ArrowRight, ChevronRight, Sparkles,
  Activity, GraduationCap, Bell, PhoneCall,
  BarChart2, Calendar, Target, Minus,
} from 'lucide-react';
import { Student, Lead, Batch, Invoice, ActivityLog } from '../types';
import { formatINR } from '../utils/format';
import { getCurrentBillingPeriodKey, formatBillingPeriod } from '../utils/billing';
import { useTenant } from '../contexts/TenantContext';

// ─── Period helpers ───────────────────────────────────────────────────────────

function getPrevPeriodKey(key: string): string {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(y, m - 2, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function getLast6Periods(current: string): string[] {
  const [y, m] = current.split('-').map(Number);
  return Array.from({ length: 6 }, (_, i) => {
    const d = new Date(y, m - 1 - (5 - i), 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
}

function timeAgo(ts: string): string {
  const diff = Date.now() - new Date(ts).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

// ─── SVG: Donut Chart ─────────────────────────────────────────────────────────

function DonutChart({ pct, size = 72, color = '#4F46E5' }: {
  pct: number; size?: number; color?: string;
}) {
  const r = (size - 10) / 2;
  const cx = size / 2, cy = size / 2;
  const circ = 2 * Math.PI * r;
  const dash = Math.min(Math.max(pct, 0), 100) / 100 * circ;
  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }} aria-hidden="true">
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#f1f5f9" strokeWidth="7" />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeWidth="7"
        strokeDasharray={`${dash.toFixed(2)} ${circ.toFixed(2)}`} strokeLinecap="round" />
    </svg>
  );
}

// ─── SVG: Revenue Line Chart ──────────────────────────────────────────────────

function RevenueLineChart({ data }: { data: Array<{ label: string; amount: number }> }) {
  const W = 500, H = 110;
  const PAD = { t: 8, r: 12, b: 28, l: 52 };
  const plotW = W - PAD.l - PAD.r;
  const plotH = H - PAD.t - PAD.b;
  const max = Math.max(...data.map(d => d.amount), 20000);

  const toX = (i: number) =>
    data.length < 2 ? PAD.l + plotW / 2 : PAD.l + (i / (data.length - 1)) * plotW;
  const toY = (v: number) => PAD.t + plotH - (v / max) * plotH;

  const pathD = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'}${toX(i).toFixed(1)},${toY(d.amount).toFixed(1)}`)
    .join(' ');
  const areaD =
    `M${PAD.l.toFixed(1)},${(PAD.t + plotH).toFixed(1)} ` +
    data.map((d, i) => `L${toX(i).toFixed(1)},${toY(d.amount).toFixed(1)}`).join(' ') +
    ` L${toX(data.length - 1).toFixed(1)},${(PAD.t + plotH).toFixed(1)} Z`;

  const fmtAmt = (v: number) => {
    if (v === 0) return '₹0';
    if (v >= 100000) return `₹${(v / 100000).toFixed(0)}L`;
    if (v >= 1000) return `₹${(v / 1000).toFixed(0)}K`;
    return `₹${v}`;
  };

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" aria-label="Revenue trend over last 6 months">
      <defs>
        <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4F46E5" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#4F46E5" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0.25, 0.5, 0.75].map((f, i) => (
        <g key={i}>
          <line x1={PAD.l} y1={toY(max * f)} x2={PAD.l + plotW} y2={toY(max * f)}
            stroke="#ece9e4" strokeWidth="1" strokeDasharray="3 4" />
          <text x={PAD.l - 5} y={toY(max * f) + 3.5} textAnchor="end" fontSize="9" fill="#a8a29e">
            {fmtAmt(max * f)}
          </text>
        </g>
      ))}
      {data.length > 1 && <path d={areaD} fill="url(#revFill)" />}
      {data.length > 1 && (
        <path d={pathD} fill="none" stroke="#4F46E5" strokeWidth="2"
          strokeLinecap="round" strokeLinejoin="round" />
      )}
      {data.map((d, i) => (
        <g key={i}>
          <circle cx={toX(i)} cy={toY(d.amount)} r="3.5" fill="white" stroke="#4F46E5" strokeWidth="2" />
          <text x={toX(i)} y={H - 6} textAnchor="middle" fontSize="9" fill="#a8a29e">
            {d.label.slice(0, 3)}
          </text>
        </g>
      ))}
    </svg>
  );
}

// ─── Activity icon config ─────────────────────────────────────────────────────

const ACT_CFG: Record<string, { Icon: React.ElementType; color: string; bg: string }> = {
  student:    { Icon: UserPlus,    color: 'text-blue-600',    bg: 'bg-blue-50' },
  lead:       { Icon: TrendingUp,  color: 'text-violet-600',  bg: 'bg-violet-50' },
  fee:        { Icon: IndianRupee, color: 'text-emerald-600', bg: 'bg-emerald-50' },
  batch:      { Icon: BookOpen,    color: 'text-amber-600',   bg: 'bg-amber-50' },
  attendance: { Icon: CheckCircle, color: 'text-teal-600',    bg: 'bg-teal-50' },
  ai:         { Icon: Sparkles,    color: 'text-indigo-600',  bg: 'bg-indigo-50' },
};

// ─── Props ────────────────────────────────────────────────────────────────────

interface DashboardProps {
  students: Student[];
  leads: Lead[];
  batches: Batch[];
  invoices: Invoice[];
  activities: ActivityLog[];
  onNavigate: (tab: string) => void;
  onQuickAddStudent: () => void;
  onQuickAddLead: () => void;
  onQuickCollectFee: () => void;
  isAdmin?: boolean;
}

// ─── Dashboard ────────────────────────────────────────────────────────────────

export default function Dashboard({
  students, leads, batches, invoices, activities,
  onNavigate, onQuickAddStudent, onQuickAddLead, onQuickCollectFee,
  isAdmin = true,
}: DashboardProps) {
  const { tenant } = useTenant();
  const [actFilter, setActFilter] = useState<string>('all');

  const today = new Date().toISOString().split('T')[0];
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
  const currentPeriodKey = getCurrentBillingPeriodKey();
  const prevPeriodKey = getPrevPeriodKey(currentPeriodKey);

  // ── KPI computations ────────────────────────────────────────────────────────
  const activeStudents = useMemo(() => students.filter(s => s.status === 'Active').length, [students]);

  const currentMonthStart = `${currentPeriodKey}-01`;
  const newStudentsThisMonth = useMemo(
    () => students.filter(s => s.joinDate >= currentMonthStart).length,
    [students, currentMonthStart]
  );

  const activeBatches = useMemo(() => batches.filter(b => b.status === 'active').length, [batches]);

  const currentInvoices = useMemo(
    () => invoices.filter(inv => inv.billingPeriod === currentPeriodKey),
    [invoices, currentPeriodKey]
  );
  const prevInvoices = useMemo(
    () => invoices.filter(inv => inv.billingPeriod === prevPeriodKey),
    [invoices, prevPeriodKey]
  );

  const collectAmt = (inv: any) => Number(inv.status === 'Paid' ? inv.amount : inv.paidAmount) || 0;

  const totalCollected = useMemo(
    () => invoices.reduce((acc, inv) => acc + collectAmt(inv), 0),
    [invoices]
  );
  const prevCollected = useMemo(
    () => prevInvoices.reduce((acc, inv) => acc + collectAmt(inv), 0),
    [prevInvoices]
  );
  const currentCollected = useMemo(
    () => currentInvoices.reduce((acc, inv) => acc + collectAmt(inv), 0),
    [currentInvoices]
  );
  const revenueGrowth = prevCollected > 0
    ? Math.round(((currentCollected - prevCollected) / prevCollected) * 100)
    : null;

  const totalBilled = useMemo(
    () => invoices.reduce((acc, inv) => acc + (Number(inv.amount) || 0), 0),
    [invoices]
  );
  const outstanding = useMemo(
    () => invoices
      .filter(inv => inv.status !== 'Paid')
      .reduce((acc, inv) => acc + (Number(inv.amount) || 0) - (Number(inv.paidAmount) || 0), 0),
    [invoices]
  );
  const unpaidInvoices = useMemo(() => invoices.filter(inv => inv.status !== 'Paid'), [invoices]);
  const collectionRate = totalBilled > 0 ? Math.round((totalCollected / totalBilled) * 100) : 0;

  const enrolledLeads = useMemo(() => leads.filter(l => l.status === 'Enrolled').length, [leads]);
  const totalLeads = leads.length;
  const conversionRate = totalLeads > 0 ? Math.round((enrolledLeads / totalLeads) * 100) : 0;

  // ── Revenue chart (last 6 periods) ─────────────────────────────────────────
  const revenueChartData = useMemo(() => {
    const latestInvoicePeriod = invoices
      .map(inv => inv.billingPeriod)
      .filter(Boolean)
      .sort()
      .at(-1);
    const anchor = latestInvoicePeriod && latestInvoicePeriod > currentPeriodKey
      ? latestInvoicePeriod
      : currentPeriodKey;
    const periods = getLast6Periods(anchor);
    return periods.map(p => {
      const amount = invoices
        .filter(inv => inv.billingPeriod === p)
        .reduce((acc, inv) => acc + collectAmt(inv), 0);
      return { label: formatBillingPeriod(p), amount };
    });
  }, [invoices, currentPeriodKey]);

  // ── Lead funnel ─────────────────────────────────────────────────────────────
  const funnelStages = useMemo(() => {
    const stages = [
      { key: 'New',           label: 'New Inquiries',   color: '#94a3b8' },
      { key: 'Contacted',     label: 'Contacted',       color: '#818cf8' },
      { key: 'Demo Scheduled',label: 'Demo Scheduled',  color: '#a78bfa' },
      { key: 'Enrolled',      label: 'Converted',       color: '#10b981' },
    ] as const;
    const counts = stages.map(s => ({
      ...s,
      count: leads.filter(l => l.status === s.key).length,
    }));
    const maxCount = Math.max(...counts.map(c => c.count), 1);
    return counts.map(c => ({ ...c, pct: Math.round((c.count / totalLeads) * 100) || 0, barW: (c.count / maxCount) * 100 }));
  }, [leads, totalLeads]);

  // ── Action center ───────────────────────────────────────────────────────────
  const overdueInvoices = useMemo(
    () => unpaidInvoices.filter(inv => inv.dueDate < today),
    [unpaidInvoices, today]
  );
  const upcomingInvoices = useMemo(
    () => unpaidInvoices.filter(inv => inv.dueDate >= today),
    [unpaidInvoices, today]
  );
  const overdueFollowUps = useMemo(
    () => leads.filter(l => l.nextFollowUpDate && l.nextFollowUpDate < today && l.status !== 'Enrolled' && l.status !== 'Closed/Lost'),
    [leads, today]
  );
  const newUncontacted = useMemo(
    () => leads.filter(l => l.status === 'New'),
    [leads]
  );

  type Severity = 'high' | 'medium' | 'low';
  const actionItems = useMemo(() => {
    const items: Array<{
      id: string; severity: Severity; Icon: React.ElementType;
      label: string; detail: string; actionLabel: string; onAction: () => void;
    }> = [
      ...overdueInvoices.map(inv => ({
        id: inv.id, severity: 'high' as Severity, Icon: AlertCircle,
        label: inv.studentName,
        detail: `${formatINR(inv.amount - inv.paidAmount)} overdue · Due ${inv.dueDate}`,
        actionLabel: 'Collect', onAction: () => onNavigate('billing'),
      })),
      ...overdueFollowUps.map(lead => ({
        id: lead.id, severity: 'high' as Severity, Icon: PhoneCall,
        label: lead.name,
        detail: `Follow-up overdue · ${lead.nextFollowUpDate}`,
        actionLabel: 'Follow Up', onAction: () => onNavigate('leads'),
      })),
      ...upcomingInvoices.slice(0, 2).map(inv => ({
        id: `up-${inv.id}`, severity: 'medium' as Severity, Icon: Clock,
        label: inv.studentName,
        detail: `${formatINR(inv.amount - inv.paidAmount)} due · ${inv.dueDate}`,
        actionLabel: 'Collect', onAction: () => onNavigate('billing'),
      })),
      ...newUncontacted.slice(0, 2).map(lead => ({
        id: `nc-${lead.id}`, severity: 'low' as Severity, Icon: Bell,
        label: lead.name,
        detail: `New inquiry · not yet contacted`,
        actionLabel: 'Contact', onAction: () => onNavigate('leads'),
      })),
    ];
    return items.slice(0, 4);
  }, [overdueInvoices, overdueFollowUps, upcomingInvoices, newUncontacted, onNavigate]);

  const sevStyle: Record<Severity, string> = {
    high:   'bg-rose-50 border-rose-100 text-rose-600',
    medium: 'bg-amber-50 border-amber-100 text-amber-600',
    low:    'bg-blue-50 border-blue-100 text-blue-600',
  };
  const sevBadge: Record<Severity, string> = {
    high:   'bg-rose-100 text-rose-700',
    medium: 'bg-amber-100 text-amber-700',
    low:    'bg-blue-100 text-blue-700',
  };

  // ── Batch occupancy ─────────────────────────────────────────────────────────
  const batchOccData = useMemo(() => {
    const withCap = batches.filter(b => b.maxCapacity > 0);
    const high   = withCap.filter(b => b.currentEnrollment / b.maxCapacity >= 0.9).length;
    const medium = withCap.filter(b => { const r = b.currentEnrollment / b.maxCapacity; return r >= 0.6 && r < 0.9; }).length;
    const low    = withCap.filter(b => b.currentEnrollment / b.maxCapacity < 0.6).length;
    const avg    = withCap.length > 0
      ? Math.round(withCap.reduce((acc, b) => acc + b.currentEnrollment / b.maxCapacity, 0) / withCap.length * 100)
      : 0;
    return { high, medium, low, avg, total: batches.length };
  }, [batches]);

  // ── Today's classes ─────────────────────────────────────────────────────────
  const DAY_ABBRS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const todayAbbr = DAY_ABBRS[new Date().getDay()];
  const todayBatches = useMemo(
    () => batches
      .filter(b => b.status === 'active' && b.daysOfWeek.includes(todayAbbr))
      .slice(0, 5),
    [batches, todayAbbr]
  );

  // ── Activity feed ───────────────────────────────────────────────────────────
  const filteredActivities = useMemo(() => {
    const base = actFilter === 'all' ? activities : activities.filter(a => a.type === actFilter);
    return base.slice(0, 20);
  }, [activities, actFilter]);

  const groupedActivities = useMemo(() => ({
    today:     filteredActivities.filter(a => a.timestamp.startsWith(today)),
    yesterday: filteredActivities.filter(a => a.timestamp.startsWith(yesterday)),
    earlier:   filteredActivities.filter(a => !a.timestamp.startsWith(today) && !a.timestamp.startsWith(yesterday)),
  }), [filteredActivities, today, yesterday]);

  // ── Render ───────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6">

      {/* ── Page Header ──────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-xs text-stone-400 font-medium uppercase tracking-widest mb-1">
            {tenant.legalName}
          </p>
          <h1 className="text-2xl font-bold text-stone-900 tracking-tight">Dashboard</h1>
          <p className="text-sm text-stone-400 mt-0.5">
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={onQuickAddStudent}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 rounded-lg shadow-sm transition-colors cursor-pointer">
            <UserPlus className="w-3.5 h-3.5" />
            Add Student
          </button>
          <button onClick={onQuickAddLead}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-stone-700 bg-white border border-stone-200 hover:bg-stone-50 rounded-lg transition-colors cursor-pointer shadow-sm">
            <TrendingUp className="w-3.5 h-3.5" />
            New Inquiry
          </button>
          <button onClick={onQuickCollectFee}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-stone-700 bg-white border border-stone-200 hover:bg-stone-50 rounded-lg transition-colors cursor-pointer shadow-sm">
            <IndianRupee className="w-3.5 h-3.5" />
            Record Fee
          </button>
        </div>
      </div>

      {/* ── KPI Row ──────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">

        {/* Students */}
        <motion.div whileHover={{ y: -2 }} transition={{ duration: 0.15 }}
          className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm cursor-default">
          <div className="flex items-start justify-between mb-3">
            <div className="p-2 rounded-lg bg-blue-50">
              <Users className="w-4 h-4 text-blue-600" />
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">Students</span>
          </div>
          <div className="text-3xl font-bold text-stone-900">{activeStudents}</div>
          <div className="flex items-center justify-between mt-2">
            <span className="text-xs text-stone-400">{students.length} total</span>
            {newStudentsThisMonth > 0 && (
              <span className="flex items-center gap-0.5 text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded-full">
                <TrendingUp className="w-2.5 h-2.5" />+{newStudentsThisMonth} this month
              </span>
            )}
          </div>
        </motion.div>

        {/* Active Batches */}
        <motion.div whileHover={{ y: -2 }} transition={{ duration: 0.15 }}
          className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm cursor-default">
          <div className="flex items-start justify-between mb-3">
            <div className="p-2 rounded-lg bg-violet-50">
              <BookOpen className="w-4 h-4 text-violet-600" />
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">Batches</span>
          </div>
          <div className="text-3xl font-bold text-stone-900">{activeBatches}</div>
          <div className="flex items-center justify-between mt-2">
            <span className="text-xs text-stone-400">{batches.length} total</span>
            {todayBatches.length > 0 && (
              <span className="text-[10px] font-semibold text-violet-600 bg-violet-50 px-1.5 py-0.5 rounded-full">
                {todayBatches.length} today
              </span>
            )}
          </div>
        </motion.div>

        {/* Monthly Revenue — Admin only */}
        {isAdmin && (
        <motion.div whileHover={{ y: -2 }} transition={{ duration: 0.15 }}
          className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm cursor-default">
          <div className="flex items-start justify-between mb-3">
            <div className="p-2 rounded-lg bg-emerald-50">
              <IndianRupee className="w-4 h-4 text-emerald-600" />
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">Revenue</span>
          </div>
          <div className="text-3xl font-bold text-stone-900">{formatINR(totalCollected)}</div>
          <div className="flex items-center justify-between mt-2">
            <span className="text-xs text-stone-400">All billing cycles</span>
            {revenueGrowth !== null && (
              <span className={`flex items-center gap-0.5 text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                revenueGrowth >= 0 ? 'text-emerald-600 bg-emerald-50' : 'text-rose-600 bg-rose-50'
              }`}>
                {revenueGrowth >= 0 ? <TrendingUp className="w-2.5 h-2.5" /> : <TrendingDown className="w-2.5 h-2.5" />}
                {Math.abs(revenueGrowth)}% vs last
              </span>
            )}
          </div>
        </motion.div>
        )}

        {/* Fees Outstanding — Admin only */}
        {isAdmin && (
        <motion.div whileHover={{ y: -2 }} transition={{ duration: 0.15 }}
          className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm cursor-default">
          <div className="flex items-start justify-between mb-3">
            <div className="p-2 rounded-lg bg-rose-50">
              <AlertCircle className="w-4 h-4 text-rose-500" />
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">Outstanding</span>
          </div>
          <div className="text-3xl font-bold text-stone-900">{formatINR(outstanding)}</div>
          <div className="flex items-center justify-between mt-2">
            <span className="text-xs text-stone-400">{unpaidInvoices.length} invoice{unpaidInvoices.length !== 1 ? 's' : ''}</span>
            {overdueInvoices.length > 0 && (
              <span className="text-[10px] font-semibold text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded-full">
                {overdueInvoices.length} overdue
              </span>
            )}
          </div>
        </motion.div>
        )}

        {/* Lead Conversion */}
        <motion.div whileHover={{ y: -2 }} transition={{ duration: 0.15 }}
          className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm cursor-default">
          <div className="flex items-start justify-between mb-3">
            <div className="p-2 rounded-lg bg-indigo-50">
              <Target className="w-4 h-4 text-indigo-600" />
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">Conversion</span>
          </div>
          <div className="text-3xl font-bold text-stone-900">{conversionRate}%</div>
          <div className="flex items-center justify-between mt-2">
            <span className="text-xs text-stone-400">{enrolledLeads} of {totalLeads} leads</span>
            {totalLeads > 0 && (
              <span className="text-[10px] font-semibold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded-full">
                Pipeline
              </span>
            )}
          </div>
        </motion.div>
      </div>

      {/* ── Main Section ────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Left column (2/3) */}
        <div className="lg:col-span-2 space-y-6">

          {/* Revenue Overview */}
          <div className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm">
            <div className="flex items-start justify-between mb-1">
              <div>
                <div className="flex items-center gap-2 mb-0.5">
                  <BarChart2 className="w-4 h-4 text-stone-400" />
                  <h3 className="text-sm font-semibold text-stone-900">Revenue Overview</h3>
                </div>
                <p className="text-xs text-stone-400">Collected fees — last 6 months</p>
              </div>
              <div className="text-right">
                <div className="text-xl font-bold text-stone-900">{formatINR(totalCollected)}</div>
                {revenueGrowth !== null && (
                  <div className={`flex items-center justify-end gap-0.5 text-xs font-semibold mt-0.5 ${
                    revenueGrowth >= 0 ? 'text-emerald-600' : 'text-rose-600'
                  }`}>
                    {revenueGrowth >= 0
                      ? <TrendingUp className="w-3 h-3" />
                      : <TrendingDown className="w-3 h-3" />}
                    {Math.abs(revenueGrowth)}% vs {formatBillingPeriod(prevPeriodKey)}
                  </div>
                )}
              </div>
            </div>
            <div className="mt-4">
              <RevenueLineChart data={revenueChartData} />
            </div>
            {revenueChartData.every(d => d.amount === 0) && (
              <p className="text-center text-xs text-stone-400 mt-2">
                Revenue data will appear as invoices are collected.
              </p>
            )}
          </div>

          {/* Lead Funnel */}
          <div className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-stone-400" />
                <h3 className="text-sm font-semibold text-stone-900">Lead Pipeline</h3>
              </div>
              <button onClick={() => onNavigate('leads')}
                className="flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-700 font-medium cursor-pointer">
                View All <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
            {totalLeads === 0 ? (
              <div className="text-center py-6">
                <Target className="w-8 h-8 text-stone-200 mx-auto mb-2" />
                <p className="text-xs text-stone-400">No leads yet. Add your first inquiry.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {funnelStages.map(stage => (
                  <div key={stage.key}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-medium text-stone-600">{stage.label}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-stone-900">{stage.count}</span>
                        <span className="text-[10px] text-stone-400 w-8 text-right">{stage.pct}%</span>
                      </div>
                    </div>
                    <div className="w-full h-2 bg-stone-100 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${stage.barW}%` }}
                        transition={{ duration: 0.6, ease: 'easeOut' }}
                        className="h-full rounded-full"
                        style={{ backgroundColor: stage.color }}
                      />
                    </div>
                  </div>
                ))}
                <div className="pt-2 border-t border-stone-100 flex items-center justify-between">
                  <span className="text-xs text-stone-400">{totalLeads} total inquiries</span>
                  <span className="text-xs text-stone-400">
                    {leads.filter(l => l.status === 'Closed/Lost').length} lost
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Secondary row: Batch Occupancy + Today's Classes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">

            {/* Batch Occupancy */}
            <div className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-stone-400" />
                  <h3 className="text-sm font-semibold text-stone-900">Batch Occupancy</h3>
                </div>
                <button onClick={() => onNavigate('batches')}
                  className="text-xs text-indigo-600 hover:text-indigo-700 font-medium cursor-pointer flex items-center gap-0.5">
                  View All <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
              {batches.length === 0 ? (
                <div className="text-center py-4">
                  <BookOpen className="w-8 h-8 text-stone-200 mx-auto mb-2" />
                  <p className="text-xs text-stone-400">No batches yet.</p>
                </div>
              ) : (
                <div className="flex items-center gap-4">
                  <div className="relative shrink-0">
                    <DonutChart pct={batchOccData.avg} size={72}
                      color={batchOccData.avg >= 80 ? '#10b981' : batchOccData.avg >= 50 ? '#f59e0b' : '#f43f5e'} />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-sm font-bold text-stone-900">{batchOccData.avg}%</span>
                    </div>
                  </div>
                  <div className="flex-1 space-y-2 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-stone-500 flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
                        High (90%+)
                      </span>
                      <span className="text-xs font-semibold text-stone-800">{batchOccData.high}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-stone-500 flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-amber-400 inline-block" />
                        Medium (60–89%)
                      </span>
                      <span className="text-xs font-semibold text-stone-800">{batchOccData.medium}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-stone-500 flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-rose-400 inline-block" />
                        Low (&lt;60%)
                      </span>
                      <span className="text-xs font-semibold text-stone-800">{batchOccData.low}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Today's Classes */}
            <div className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-stone-400" />
                  <h3 className="text-sm font-semibold text-stone-900">Today's Classes</h3>
                </div>
                <span className="text-[10px] font-semibold text-stone-400 bg-stone-100 px-2 py-0.5 rounded-full uppercase">
                  {todayAbbr}
                </span>
              </div>
              {todayBatches.length === 0 ? (
                <div className="text-center py-4">
                  <Calendar className="w-8 h-8 text-stone-200 mx-auto mb-2" />
                  <p className="text-xs text-stone-400">No classes scheduled today.</p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {todayBatches.map(b => {
                    const occ = b.maxCapacity > 0 ? Math.round(b.currentEnrollment / b.maxCapacity * 100) : null;
                    return (
                      <div key={b.id} className="flex items-start gap-3 p-2.5 bg-stone-50 rounded-lg border border-stone-100">
                        <div className="text-[10px] font-semibold text-indigo-600 bg-indigo-50 px-1.5 py-1 rounded min-w-[44px] text-center shrink-0 leading-tight">
                          {b.timings.split('–')[0]?.trim() || b.timings.slice(0, 7)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-stone-800 truncate">{b.name}</p>
                          <p className="text-[10px] text-stone-400 truncate">{b.tutor}</p>
                        </div>
                        {occ !== null && (
                          <span className={`text-[10px] font-semibold shrink-0 px-1.5 py-0.5 rounded ${
                            occ >= 90 ? 'text-emerald-700 bg-emerald-50' : occ >= 60 ? 'text-amber-700 bg-amber-50' : 'text-rose-700 bg-rose-50'
                          }`}>
                            {occ}%
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right column (1/3) */}
        <div className="space-y-6">

          {/* Action Center */}
          <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-stone-400" />
                <h3 className="text-sm font-semibold text-stone-900">Action Required</h3>
              </div>
              {actionItems.length > 0 && (
                <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full">
                  {actionItems.length}
                </span>
              )}
            </div>

            {actionItems.length === 0 ? (
              <div className="text-center py-6">
                <CheckCircle className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
                <p className="text-xs font-semibold text-stone-700">All caught up</p>
                <p className="text-xs text-stone-400 mt-0.5">No pending actions.</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {actionItems.map(item => {
                  const Icon = item.Icon;
                  return (
                    <div key={item.id}
                      className={`p-3 rounded-lg border ${sevStyle[item.severity]} flex items-start gap-2.5`}>
                      <Icon className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold truncate">{item.label}</p>
                        <p className="text-[10px] opacity-80 mt-0.5 leading-snug">{item.detail}</p>
                      </div>
                      <button onClick={item.onAction}
                        className={`text-[10px] font-bold shrink-0 px-2 py-1 rounded cursor-pointer ${sevBadge[item.severity]}`}>
                        {item.actionLabel}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Fee Collection */}
          <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <IndianRupee className="w-4 h-4 text-stone-400" />
                <div>
                  <h3 className="text-sm font-semibold text-stone-900">Fee Collection</h3>
                  <p className="text-[10px] text-stone-400">{formatBillingPeriod(currentPeriodKey)}</p>
                </div>
              </div>
              <button onClick={() => onNavigate('billing')}
                className="text-xs text-indigo-600 hover:text-indigo-700 font-medium cursor-pointer flex items-center gap-0.5">
                Details <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {totalBilled === 0 ? (
              <div className="text-center py-4">
                <p className="text-xs text-stone-400">No invoices for this period.</p>
              </div>
            ) : (
              <div className="flex items-center gap-4">
                <div className="relative shrink-0">
                  <DonutChart pct={collectionRate} size={68}
                    color={collectionRate >= 80 ? '#10b981' : collectionRate >= 50 ? '#f59e0b' : '#f43f5e'} />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-sm font-bold text-stone-900">{collectionRate}%</span>
                  </div>
                </div>
                <div className="flex-1 space-y-2 min-w-0">
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-stone-500">Collected</span>
                    <span className="text-xs font-semibold text-emerald-600">{formatINR(totalCollected)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-stone-500">Outstanding</span>
                    <span className="text-xs font-semibold text-rose-600">{formatINR(outstanding)}</span>
                  </div>
                  <div className="flex justify-between items-center border-t border-stone-100 pt-1.5">
                    <span className="text-xs text-stone-400">Total billed</span>
                    <span className="text-xs font-medium text-stone-700">{formatINR(totalBilled)}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Recent Activity */}
          <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-stone-400" />
                <h3 className="text-sm font-semibold text-stone-900">Recent Activity</h3>
              </div>
            </div>

            {/* Filter chips */}
            <div className="flex flex-wrap gap-1.5 mb-4">
              {(['all', 'student', 'lead', 'fee', 'batch'] as const).map(f => (
                <button key={f} onClick={() => setActFilter(f)}
                  className={`text-[10px] font-semibold px-2.5 py-1 rounded-full capitalize transition-colors cursor-pointer ${
                    actFilter === f
                      ? 'bg-stone-900 text-white'
                      : 'bg-stone-100 text-stone-500 hover:bg-stone-200'
                  }`}>
                  {f === 'all' ? 'All' : f === 'fee' ? 'Fees' : f.charAt(0).toUpperCase() + f.slice(1) + 's'}
                </button>
              ))}
            </div>

            {filteredActivities.length === 0 ? (
              <div className="text-center py-6">
                <Activity className="w-8 h-8 text-stone-200 mx-auto mb-2" />
                <p className="text-xs text-stone-400">No activity yet.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {((['today', 'yesterday', 'earlier'] as const).filter(g => groupedActivities[g].length > 0)).map(group => (
                  <div key={group}>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-stone-400 mb-2">
                      {group === 'today' ? 'Today' : group === 'yesterday' ? 'Yesterday' : 'Earlier'}
                    </p>
                    <div className="space-y-2.5">
                      {groupedActivities[group].slice(0, group === 'today' ? 5 : 3).map(act => {
                        const cfg = ACT_CFG[act.type] ?? ACT_CFG.batch;
                        const Icon = cfg.Icon;
                        return (
                          <div key={act.id} className="flex items-start gap-2.5">
                            <div className={`p-1.5 rounded-lg shrink-0 ${cfg.bg}`}>
                              <Icon className={`w-3 h-3 ${cfg.color}`} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-xs text-stone-700 leading-snug">{act.message}</p>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <span className="text-[10px] text-stone-400">{timeAgo(act.timestamp)}</span>
                                <span className="text-[10px] text-stone-300">·</span>
                                <span className="text-[10px] text-stone-400">{act.actor}</span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* AI Center Callout */}
          <div className="bg-gradient-to-br from-indigo-50 to-slate-50 border border-indigo-100 rounded-xl p-5">
            <div className="flex items-start gap-3 mb-3">
              <div className="p-2 bg-indigo-100 rounded-lg shrink-0">
                <Sparkles className="w-4 h-4 text-indigo-600" />
              </div>
              <div>
                <p className="text-xs font-semibold text-stone-900">AI Assistant</p>
                <p className="text-[10px] text-stone-500 mt-0.5 leading-snug">
                  Draft parent updates, analyse inquiries, generate reports.
                </p>
              </div>
            </div>
            <button onClick={() => onNavigate('ai')}
              className="w-full flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-stone-900 hover:bg-stone-800 rounded-lg transition-colors cursor-pointer">
              Open AI Center <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
