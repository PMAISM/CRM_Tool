/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  IndianRupee,
  Plus,
  Search,
  CheckCircle,
  XCircle,
  Printer,
  X,
  CreditCard,
  FileText,
} from 'lucide-react';
import { Invoice, Student, InvoiceCreateInput } from '../types';
import { useToast } from './Toast';
import { formatINR } from '../utils/format';
import { getCurrentBillingPeriodKey, getDefaultDueDate, formatBillingPeriod } from '../utils/billing';
import { useTenant } from '../contexts/TenantContext';

interface FeesBillingProps {
  invoices: Invoice[];
  students: Student[];
  onAddInvoice: (invoice: InvoiceCreateInput) => void;
  onRecordPayment: (invoiceId: string, amount: number) => void;
}

export default function FeesBilling({ invoices, students, onAddInvoice, onRecordPayment }: FeesBillingProps) {
  const { showToast } = useToast();
  const { tenant } = useTenant();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Paid' | 'Unpaid' | 'Partial'>('All');

  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [isAddingInvoice, setIsAddingInvoice] = useState(false);
  const [isRecordingPayment, setIsRecordingPayment] = useState(false);

  const [formStudentId, setFormStudentId] = useState('');
  const [formBillingPeriod, setFormBillingPeriod] = useState(getCurrentBillingPeriodKey);
  const [formDueDate, setFormDueDate] = useState(() => getDefaultDueDate(30));
  const [formDescription, setFormDescription] = useState('Tuition Fee');
  const [formAmount, setFormAmount] = useState<number | ''>('');

  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState('Online Bank Transfer');

  const filteredInvoices = invoices.filter(inv => {
    const student = students.find(s => s.id === inv.studentId);
    const sName = student ? student.name : inv.studentName;
    const matchesSearch =
      sName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inv.id.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'All' || inv.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const detailRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (selectedInvoice && window.innerWidth < 768) {
      setTimeout(() => detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    }
  }, [selectedInvoice]);

  const totalInvoiced = invoices.reduce((acc, inv) => acc + inv.amount, 0);
  const totalCollected = invoices.reduce(
    (acc, inv) => acc + (inv.status === 'Paid' ? inv.amount : inv.paidAmount),
    0
  );
  const totalOutstanding = totalInvoiced - totalCollected;
  const collectionPct = totalInvoiced > 0 ? Math.round((totalCollected / totalInvoiced) * 100) : 0;

  const handleOpenPayment = (inv: Invoice) => {
    setSelectedInvoice(inv);
    setPaymentAmount(inv.amount - inv.paidAmount);
    setPaymentMethod('Online Bank Transfer');
    setIsRecordingPayment(true);
  };

  const handleSubmitPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoice) return;
    if (paymentAmount <= 0) {
      showToast('Please enter a valid payment amount.', 'error');
      return;
    }
    onRecordPayment(selectedInvoice.id, paymentAmount);
    setIsRecordingPayment(false);
    setSelectedInvoice({
      ...selectedInvoice,
      paidAmount: selectedInvoice.paidAmount + paymentAmount,
      status: selectedInvoice.paidAmount + paymentAmount >= selectedInvoice.amount ? 'Paid' : 'Partial',
    });
    showToast(`Payment of ${formatINR(paymentAmount)} via ${paymentMethod} recorded.`, 'success');
  };

  const handleSubmitAddInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    const student = students.find(s => s.id === formStudentId);
    if (!student) { showToast('Please select a student.', 'error'); return; }
    if (!formAmount || Number(formAmount) <= 0) { showToast('Please enter a valid amount.', 'error'); return; }
    const amount = Number(formAmount);
    onAddInvoice({
      studentId: formStudentId,
      studentName: student.name,
      amount,
      dueDate: formDueDate,
      status: 'Unpaid',
      paidAmount: 0,
      billingPeriod: formBillingPeriod,
      items: [{ description: formDescription || 'Tuition Fee', amount }],
    });
    setIsAddingInvoice(false);
    setFormStudentId('');
    setFormDescription('Tuition Fee');
    setFormAmount('');
    setFormDueDate(getDefaultDueDate(30));
    showToast(`Invoice issued for ${student.name}.`, 'success');
  };

  const inputCls = 'w-full p-2 border border-stone-200 rounded-lg text-xs text-stone-800 focus:outline-none focus:ring-1 focus:ring-indigo-500';
  const labelCls = 'text-xs font-medium text-stone-600 block mb-1';

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm flex items-center gap-4">
          <div className="p-2.5 bg-stone-100 text-stone-600 rounded-lg shrink-0">
            <IndianRupee className="w-4 h-4" />
          </div>
          <div>
            <span className="text-[10px] font-semibold text-stone-400 block uppercase tracking-wider">Total Invoiced</span>
            <span className="text-xl font-bold text-stone-900 block mt-0.5">{formatINR(totalInvoiced)}</span>
            <span className="text-[10px] text-stone-400 block mt-0.5">All billing cycles</span>
          </div>
        </div>
        <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm flex items-center gap-4">
          <div className="p-2.5 bg-green-50 text-green-600 rounded-lg shrink-0">
            <CheckCircle className="w-4 h-4" />
          </div>
          <div>
            <span className="text-[10px] font-semibold text-stone-400 block uppercase tracking-wider">Collected</span>
            <span className="text-xl font-bold text-green-600 block mt-0.5">{formatINR(totalCollected)}</span>
            <span className="text-[10px] text-stone-400 block mt-0.5">Realized income</span>
          </div>
        </div>
        <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm flex items-center gap-4">
          <div className="p-2.5 bg-rose-50 text-rose-600 rounded-lg shrink-0">
            <XCircle className="w-4 h-4" />
          </div>
          <div>
            <span className="text-[10px] font-semibold text-stone-400 block uppercase tracking-wider">Outstanding Dues</span>
            <span className="text-xl font-bold text-rose-600 block mt-0.5">{formatINR(totalOutstanding)}</span>
            <span className="text-[10px] text-stone-400 block mt-0.5">Overdue or partial</span>
          </div>
        </div>
        <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm flex items-center gap-4">
          <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-lg shrink-0">
            <IndianRupee className="w-4 h-4" />
          </div>
          <div>
            <span className="text-[10px] font-semibold text-stone-400 block uppercase tracking-wider">Collection Rate</span>
            <span className="text-xl font-bold text-stone-900 block mt-0.5">{collectionPct}%</span>
            <span className="text-[10px] text-stone-400 block mt-0.5">Across all invoices</span>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-stone-200 rounded-xl p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:max-w-xs">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            id="billing-search-input"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder="Search by student or invoice ID..."
            className="w-full pl-8 pr-4 py-2 border border-stone-200 rounded-lg text-xs text-stone-800 placeholder-stone-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <div className="flex items-center gap-1 border border-stone-200 rounded-lg p-1 bg-stone-50">
            <span className="text-[10px] uppercase tracking-wider font-semibold text-stone-400 px-1">Status:</span>
            {(['All', 'Paid', 'Partial', 'Unpaid'] as const).map(status => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  statusFilter === status
                    ? 'bg-white text-stone-900 shadow-sm border border-stone-200'
                    : 'text-stone-500 hover:text-stone-900'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
          <button
            onClick={() => setIsAddingInvoice(true)}
            id="btn-issue-invoice"
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm cursor-pointer ml-auto transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            New Invoice
          </button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Invoice List */}
        <div className="md:col-span-2">
          <div className="bg-white border border-stone-200 rounded-xl overflow-hidden shadow-sm">
            <div className="px-5 py-4 border-b border-stone-100 flex justify-between items-center bg-stone-50/50">
              <h3 className="text-sm font-semibold text-stone-900">Payment Records</h3>
              <span className="text-[10px] bg-stone-200 text-stone-600 font-bold px-2 py-0.5 rounded-full">
                {filteredInvoices.length} invoice{filteredInvoices.length !== 1 ? 's' : ''}
              </span>
            </div>
            <div className="divide-y divide-stone-100 max-h-[480px] overflow-y-auto">
              {filteredInvoices.map(inv => (
                <div
                  key={inv.id}
                  onClick={() => setSelectedInvoice(inv)}
                  className={`p-4 hover:bg-stone-50 cursor-pointer transition-colors flex items-center justify-between gap-4 ${
                    selectedInvoice?.id === inv.id ? 'bg-indigo-50/40 border-l-4 border-indigo-500 pl-3' : ''
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-[10px] text-stone-400 font-semibold">{inv.id}</span>
                      <h4 className="text-sm font-semibold text-stone-900">{inv.studentName}</h4>
                      <span className="text-[10px] text-stone-500">({formatBillingPeriod(inv.billingPeriod)})</span>
                    </div>
                    <p className="text-xs text-stone-400">Due: {inv.dueDate}</p>
                  </div>
                  <div className="flex items-center gap-4 text-right shrink-0">
                    <div>
                      <span className="text-[10px] font-medium text-stone-400 uppercase tracking-wider block">Amount</span>
                      <span className="text-xs font-bold text-stone-800">{formatINR(inv.amount)}</span>
                    </div>
                    <div className="w-20">
                      <span className={`px-2 py-0.5 rounded-full font-bold text-[9px] uppercase block text-center ${
                        inv.status === 'Paid' ? 'bg-green-50 text-green-700' :
                        inv.status === 'Partial' ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-700'
                      }`}>
                        {inv.status}
                      </span>
                      {inv.status === 'Partial' && (
                        <span className="text-[9px] text-stone-400 block text-center mt-0.5">Paid {formatINR(inv.paidAmount)}</span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              {filteredInvoices.length === 0 && (
                <div className="p-10 text-center">
                  <FileText className="w-10 h-10 mx-auto text-stone-200 mb-3" />
                  <p className="text-sm font-semibold text-stone-600">No invoices found</p>
                  <p className="text-xs text-stone-400 mt-1">Try adjusting your filters or issue a new invoice.</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Receipt Preview */}
        <div ref={detailRef}>
          {selectedInvoice ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm space-y-4 md:sticky md:top-4 print:border-none print:shadow-none"
            >
              <div id="receipt-print-area" className="border border-stone-100 p-4 rounded-lg bg-stone-50/50 space-y-4 font-sans text-xs">
                <div className="text-center space-y-0.5 border-b border-dashed border-stone-200 pb-3">
                  <h4 className="font-semibold text-stone-900 tracking-wide text-sm">{tenant.legalName}</h4>
                  <p className="text-[9px] text-stone-400">Academic Fee Receipt</p>
                </div>
                <div className="space-y-1 text-[10px] text-stone-500">
                  <div className="flex justify-between">
                    <span>Invoice Ref:</span>
                    <span className="font-mono font-bold text-stone-800">{selectedInvoice.id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Billing Period:</span>
                    <span className="font-medium text-stone-700">{formatBillingPeriod(selectedInvoice.billingPeriod)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Due Date:</span>
                    <span className="font-medium text-stone-700">{selectedInvoice.dueDate}</span>
                  </div>
                  <div className="flex justify-between border-t border-stone-100 pt-1 mt-1">
                    <span className="font-semibold text-stone-700">Student:</span>
                    <span className="font-bold text-indigo-700">{selectedInvoice.studentName}</span>
                  </div>
                </div>
                <div className="space-y-2 pt-2 border-t border-stone-200/50">
                  <span className="text-[9px] font-bold text-stone-400 block uppercase tracking-wider">Line Items:</span>
                  <div className="space-y-1.5 max-h-[140px] overflow-y-auto pr-1">
                    {selectedInvoice.items.map((it, idx) => (
                      <div key={idx} className="flex justify-between text-[11px] text-stone-600">
                        <span>{it.description}</span>
                        <span className="font-semibold text-stone-800">{formatINR(it.amount)}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="pt-2 border-t border-dashed border-stone-200 space-y-1 text-right">
                  <div className="flex justify-between font-medium text-xs">
                    <span className="text-stone-500">Subtotal:</span>
                    <span className="text-stone-800">{formatINR(selectedInvoice.amount)}</span>
                  </div>
                  <div className="flex justify-between font-semibold text-xs">
                    <span className="text-stone-500">Paid to Date:</span>
                    <span className="text-green-600">{formatINR(selectedInvoice.paidAmount)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-stone-900 border-t border-stone-200 pt-1 mt-1 text-sm">
                    <span>Outstanding:</span>
                    <span className={selectedInvoice.amount - selectedInvoice.paidAmount > 0 ? 'text-rose-600' : 'text-stone-900'}>
                      {formatINR(selectedInvoice.amount - selectedInvoice.paidAmount)}
                    </span>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                {selectedInvoice.status !== 'Paid' && (
                  <button
                    onClick={() => handleOpenPayment(selectedInvoice)}
                    className="flex items-center justify-center gap-1.5 py-2 text-white bg-green-600 hover:bg-green-700 rounded-lg font-semibold cursor-pointer transition-colors"
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    Record Payment
                  </button>
                )}
                <button
                  onClick={() => window.print()}
                  className={`flex items-center justify-center gap-1.5 py-2 border border-stone-200 rounded-lg font-medium cursor-pointer text-stone-600 hover:bg-stone-50 transition-colors ${
                    selectedInvoice.status === 'Paid' ? 'col-span-2' : ''
                  }`}
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print
                </button>
              </div>
            </motion.div>
          ) : (
            <div className="bg-stone-50 border border-dashed border-stone-300 rounded-xl p-8 text-center text-stone-400 sticky top-4">
              <FileText className="w-10 h-10 mx-auto text-stone-300 mb-3" />
              <h3 className="text-sm font-medium text-stone-600">Select Invoice</h3>
              <p className="text-xs mt-1">Click a record to preview the receipt or record a payment.</p>
            </div>
          )}
        </div>
      </div>

      {/* Record Payment Modal */}
      {isRecordingPayment && selectedInvoice && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-xl border border-stone-200 max-w-sm w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex justify-between items-center border-b border-stone-100 pb-3">
              <h3 className="text-sm font-semibold text-stone-900">Record Payment</h3>
              <button onClick={() => setIsRecordingPayment(false)} className="p-1 hover:bg-stone-100 rounded-lg text-stone-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmitPayment} className="space-y-4">
              <div className="p-3 bg-stone-50 rounded-lg border border-stone-100">
                <p className="text-xs text-stone-500">Outstanding for {selectedInvoice.studentName}:</p>
                <p className="text-lg font-bold text-stone-900 mt-0.5">{formatINR(selectedInvoice.amount - selectedInvoice.paidAmount)}</p>
              </div>
              <div>
                <label className={labelCls}>Amount Collected (₹) *</label>
                <input
                  type="number"
                  required
                  min={1}
                  max={selectedInvoice.amount - selectedInvoice.paidAmount}
                  value={paymentAmount}
                  onChange={e => setPaymentAmount(Number(e.target.value))}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Payment Method</label>
                <select
                  value={paymentMethod}
                  onChange={e => setPaymentMethod(e.target.value)}
                  className={inputCls}
                >
                  <option>Online Bank Transfer</option>
                  <option>Cash Receipt</option>
                  <option>Credit / Debit Card</option>
                  <option>UPI</option>
                  <option>Cheque</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 border-t border-stone-100 pt-3">
                <button type="button" onClick={() => setIsRecordingPayment(false)} className="px-3 py-2 text-xs border border-stone-200 text-stone-600 rounded-lg">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs bg-green-600 text-white font-semibold rounded-lg hover:bg-green-700">Record Payment</button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* New Invoice Modal */}
      {isAddingInvoice && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-xl border border-stone-200 max-w-md w-full shadow-2xl p-6 space-y-4"
          >
            <div className="flex justify-between items-center border-b border-stone-100 pb-3">
              <h3 className="text-sm font-semibold text-stone-900">New Invoice</h3>
              <button onClick={() => setIsAddingInvoice(false)} className="p-1 hover:bg-stone-100 rounded-lg text-stone-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmitAddInvoice} className="space-y-3.5">
              <div>
                <label className={labelCls}>Student *</label>
                <select required value={formStudentId} onChange={e => setFormStudentId(e.target.value)} className={inputCls} autoFocus>
                  <option value="">-- Select student --</option>
                  {students.filter(s => s.status === 'Active').map(s => (
                    <option key={s.id} value={s.id}>{s.name}{s.gradeOrClass && s.gradeOrClass !== 'Not specified' ? ` · ${s.gradeOrClass}` : ''}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>Fee Description</label>
                <input
                  type="text"
                  value={formDescription}
                  onChange={e => setFormDescription(e.target.value)}
                  placeholder="e.g. Tuition Fee, Registration Fee..."
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Amount (₹) *</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={formAmount}
                  onChange={e => setFormAmount(e.target.value === '' ? '' : Number(e.target.value))}
                  placeholder="Enter amount"
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Billing Month</label>
                  <input type="month" required value={formBillingPeriod} onChange={e => setFormBillingPeriod(e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Due Date</label>
                  <input type="date" required value={formDueDate} onChange={e => setFormDueDate(e.target.value)} className={inputCls} />
                </div>
              </div>
              <div className="flex justify-end gap-2 border-t border-stone-100 pt-3">
                <button type="button" onClick={() => setIsAddingInvoice(false)} className="px-4 py-2 text-xs border border-stone-200 text-stone-600 rounded-lg hover:bg-stone-50">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700">Create Invoice</button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
