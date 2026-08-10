/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { motion } from 'motion/react';
import {
  Plus,
  MessageSquare,
  Phone,
  Mail,
  Clock,
  Sparkles,
  UserPlus,
  Trash2,
  X,
  Copy,
  Check,
  ChevronRight,
  User,
  GraduationCap,
  FileSpreadsheet,
  AlertCircle,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { Lead, Batch, LeadCreateInput } from '../types';
import { useToast } from './Toast';

interface LeadsTrackerProps {
  leads: Lead[];
  batches: Batch[];
  onAddLead: (lead: LeadCreateInput) => void;
  onUpdateLeadStatus: (leadId: string, status: Lead['status']) => void;
  onAddFollowUpNote: (leadId: string, note: string) => void;
  onEnrollLead: (lead: Lead, batchId: string) => void;
  onDeleteLead: (leadId: string) => void;
}

const EMPTY_STATE_TEXT: Record<Lead['status'], { title: string; sub?: string }> = {
  New: { title: 'No new inquiries', sub: 'Add one to get started' },
  Contacted: { title: 'None contacted yet' },
  'Demo Scheduled': { title: 'No demos scheduled' },
  Enrolled: { title: 'No enrollments yet' },
  'Closed/Lost': { title: 'None closed' },
};

export default function LeadsTracker({
  leads,
  batches,
  onAddLead,
  onUpdateLeadStatus,
  onAddFollowUpNote,
  onEnrollLead,
  onDeleteLead,
}: LeadsTrackerProps) {
  const { showToast, showConfirm } = useToast();

  const [activeView, setActiveView] = useState<'board' | 'list'>('board');
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [isAddingLead, setIsAddingLead] = useState(false);
  const [newNoteText, setNewNoteText] = useState('');

  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formGrade, setFormGrade] = useState('Class 10');
  const [formSubject, setFormSubject] = useState('Mathematics');
  const [formInquiryText, setFormInquiryText] = useState('');
  const [formNextFollowUp, setFormNextFollowUp] = useState('');

  const [aiAnalyzing, setAiAnalyzing] = useState(false);
  const [aiResult, setAiResult] = useState<{
    gradeExtract: string;
    subjectExtract: string;
    timingExtract: string;
    suggestedBatchIds: string[];
    suggestedResponse: string;
  } | null>(null);
  const [copiedResponse, setCopiedResponse] = useState(false);

  const [isEnrolling, setIsEnrolling] = useState(false);
  const [enrollBatchId, setEnrollBatchId] = useState('');

  // Excel import state
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importPreview, setImportPreview] = useState<{ name: string; phone: string; selected: boolean }[]>([]);
  const [importError, setImportError] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);

  const columns: { id: Lead['status']; title: string; color: string }[] = [
    { id: 'New', title: 'New Inquiries', color: 'border-t-4 border-t-sky-400' },
    { id: 'Contacted', title: 'Contacted', color: 'border-t-4 border-t-amber-400' },
    { id: 'Demo Scheduled', title: 'Demo / Trial', color: 'border-t-4 border-t-indigo-500' },
    { id: 'Enrolled', title: 'Enrolled', color: 'border-t-4 border-t-green-500' },
    { id: 'Closed/Lost', title: 'Closed / Lost', color: 'border-t-4 border-t-stone-400' },
  ];

  const formatIndianPhone = (raw: string | number): string => {
    let digits = String(raw).replace(/\D/g, '');
    if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
    if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
    if (digits.length === 10) return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
    return String(raw);
  };

  // Search keywords in priority order; first keyword with any matching header wins
  const findColumn = (headers: string[], keywords: string[]): number => {
    const normalize = (s: string) => s.toLowerCase().replace(/_/g, ' ');
    for (const k of keywords) {
      const idx = headers.findIndex(h => normalize(h).includes(k));
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError('');
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = new Uint8Array(ev.target!.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows: string[][] = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' }) as string[][];
        if (rows.length < 2) {
          setImportError('The file appears to be empty or has no data rows.');
          setShowImportModal(true);
          return;
        }
        const headers = rows[0].map(h => String(h).trim());
        const nameIdx = findColumn(headers, ['full name', 'student name', 'parent name', 'lead name', 'name']);
        const phoneIdx = findColumn(headers, ['phone number', 'mobile number', 'whatsapp number', 'mobile', 'phone', 'contact number', 'tel']);
        if (nameIdx === -1 || phoneIdx === -1) {
          setImportError(
            `Could not detect Name or Phone columns.\n\nHeaders found: ${headers.join(', ')}\n\nPlease ensure your file has columns like "Full Name" and "Phone Number".`
          );
          setShowImportModal(true);
          return;
        }
        const parsed = rows.slice(1)
          .filter(row => row[nameIdx] && row[phoneIdx])
          .map(row => ({
            name: String(row[nameIdx]).trim(),
            phone: formatIndianPhone(row[phoneIdx]),
            selected: true,
          }));
        if (parsed.length === 0) {
          setImportError('No valid rows with both name and phone were found.');
          setShowImportModal(true);
          return;
        }
        setImportPreview(parsed);
        setShowImportModal(true);
      } catch {
        setImportError('Failed to read the file. Please ensure it is a valid .xlsx or .xls file.');
        setShowImportModal(true);
      }
    };
    reader.readAsArrayBuffer(file);
    e.target.value = '';
  };

  const handleImportConfirm = async () => {
    const toImport = importPreview.filter(r => r.selected);
    if (toImport.length === 0) return;
    setIsImporting(true);
    let successCount = 0;
    for (const row of toImport) {
      try {
        await onAddLead({
          name: row.name,
          phone: row.phone,
          email: '',
          gradeOrClass: '',
          courseOfInterest: '',
          status: 'New',
          rawInquiryText: 'Imported from Meta Ads leads sheet.',
          followUpNotes: ['Imported from Meta Ads leads sheet.'],
        });
        successCount++;
      } catch {
        // continue importing remaining
      }
    }
    setIsImporting(false);
    setShowImportModal(false);
    setImportPreview([]);
    showToast(`${successCount} lead${successCount !== 1 ? 's' : ''} imported successfully.`, 'success');
  };

  const handleSubmitAddLead = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName || !formPhone) {
      showToast('Name and phone number are required.', 'error');
      return;
    }
    onAddLead({
      name: formName,
      email: formEmail,
      phone: formPhone,
      gradeOrClass: '',
      courseOfInterest: '',
      status: 'New',
      rawInquiryText: formInquiryText,
      followUpNotes: formInquiryText ? [`Inquiry: ${formInquiryText}`] : ['Lead registered.'],
      nextFollowUpDate: formNextFollowUp || undefined,
    });
    setIsAddingLead(false);
    setFormName(''); setFormEmail(''); setFormPhone(''); setFormInquiryText(''); setFormNextFollowUp('');
    showToast(`${formName} added to pipeline.`, 'success');
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead || !newNoteText.trim()) return;
    onAddFollowUpNote(selectedLead.id, newNoteText);
    setSelectedLead({ ...selectedLead, followUpNotes: [...selectedLead.followUpNotes, newNoteText] });
    setNewNoteText('');
    showToast('Follow-up note added.', 'success');
  };

  const handleAIAnalyze = async () => {
    if (!selectedLead || !selectedLead.rawInquiryText) {
      showToast('This inquiry has no raw message text to analyze.', 'error');
      return;
    }
    setAiAnalyzing(true);
    setAiResult(null);
    try {
      const response = await fetch('/api/crm/analyze-lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          leadName: selectedLead.name,
          inquiryText: selectedLead.rawInquiryText,
          availableBatches: batches.map(b => ({ id: b.id, name: b.name, subject: b.subject, timings: b.timings, days: b.daysOfWeek })),
        }),
      });
      const data = await response.json();
      if (data.success) {
        setAiResult(data.analysis);
      } else {
        showToast('AI service error: ' + (data.error || 'Unknown error'), 'error');
      }
    } catch (err: any) {
      showToast('Failed to connect to AI service.', 'error');
    } finally {
      setAiAnalyzing(false);
    }
  };

  const handleCopyResponse = () => {
    if (!aiResult) return;
    navigator.clipboard.writeText(aiResult.suggestedResponse);
    setCopiedResponse(true);
    setTimeout(() => setCopiedResponse(false), 2000);
    showToast('Response copied to clipboard.', 'success');
  };

  const handleEnrollConfirm = () => {
    if (!selectedLead || !enrollBatchId) return;
    onEnrollLead(selectedLead, enrollBatchId);
    setIsEnrolling(false);
    setSelectedLead(null);
    showToast('Lead enrolled successfully as a student.', 'success');
  };

  const handleExportExcel = () => {
    if (leads.length === 0) {
      showToast('No leads to export.', 'error');
      return;
    }
    const rows = leads.map(l => ({
      'Name': l.name,
      'Phone': l.phone,
      'Email': l.email || '',
      'Status': l.status,
      'Course / Interest': l.courseOfInterest || '',
      'Grade / Class': l.gradeOrClass || '',
      'Inquiry Date': l.inquiryDate,
      'Next Follow-up': l.nextFollowUpDate || '',
      'Inquiry Message': l.rawInquiryText || '',
      'Follow-up Notes': l.followUpNotes.join(' | '),
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = [20, 16, 24, 14, 20, 14, 14, 14, 40, 50].map(w => ({ wch: w }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Leads');
    const date = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(wb, `leads_export_${date}.xlsx`);
    showToast(`${leads.length} leads exported to Excel.`, 'success');
  };

  const inputCls = 'w-full p-2 border border-stone-200 rounded-lg text-xs text-stone-800 focus:outline-none focus:ring-1 focus:ring-indigo-500';
  const labelCls = 'text-xs font-medium text-stone-600 block mb-1';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-stone-200 rounded-xl p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-stone-900">Admission Pipeline</h2>
          <p className="text-xs text-stone-500 mt-0.5">Track, follow-up, and convert inquiries into enrollments.</p>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="flex bg-stone-100 border border-stone-200 p-1 rounded-lg">
            <button
              onClick={() => setActiveView('board')}
              className={`px-3 py-1 text-xs font-semibold rounded cursor-pointer ${
                activeView === 'board' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-500 hover:text-stone-800'
              }`}
            >
              Board
            </button>
            <button
              onClick={() => setActiveView('list')}
              className={`px-3 py-1 text-xs font-semibold rounded cursor-pointer ${
                activeView === 'list' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-500 hover:text-stone-800'
              }`}
            >
              List
            </button>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls"
            className="hidden"
            onChange={handleFileChange}
          />
          <button
            onClick={handleExportExcel}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-stone-600 bg-stone-50 hover:bg-stone-100 border border-stone-200 rounded-lg shadow-sm cursor-pointer transition-colors"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Export Excel
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg shadow-sm cursor-pointer transition-colors"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Import Excel
          </button>
          <button
            onClick={() => setIsAddingLead(true)}
            id="btn-add-new-lead-inquiry"
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Inquiry
          </button>
        </div>
      </div>

      {/* Kanban / List */}
      {activeView === 'board' ? (
        <div className="flex overflow-x-auto snap-x snap-mandatory md:grid md:grid-cols-5 gap-4 pb-4 -mx-1 px-1 md:mx-0 md:px-0">
          {columns.map(col => {
            const colLeads = leads.filter(l => l.status === col.id);
            const emptyText = EMPTY_STATE_TEXT[col.id];
            return (
              <div
                key={col.id}
                className={`flex flex-col rounded-xl border border-stone-200 bg-white p-4 h-[480px] md:h-[520px] min-w-[260px] md:min-w-0 shrink-0 md:shrink snap-start ${col.color}`}
              >
                <div className="flex justify-between items-center mb-4 pb-2 border-b border-stone-100">
                  <h4 className="text-xs font-semibold text-stone-700">{col.title}</h4>
                  <span className="text-[10px] font-bold px-2 py-0.5 bg-stone-100 rounded-full text-stone-500">
                    {colLeads.length}
                  </span>
                </div>
                <div className="flex-1 space-y-2.5 overflow-y-auto pr-0.5">
                  {colLeads.map(lead => (
                    <motion.div
                      key={lead.id}
                      whileHover={{ y: -1 }}
                      onClick={() => { setSelectedLead(lead); setAiResult(null); }}
                      className="bg-white border border-stone-200 rounded-lg p-3 shadow-sm hover:shadow cursor-pointer transition-all space-y-1.5 border-l-2 border-l-stone-200"
                    >
                      <div className="flex justify-between items-start">
                        <h5 className="text-xs font-semibold text-stone-900 truncate pr-1">{lead.name}</h5>
                        <ChevronRight className="w-3 h-3 text-stone-400 shrink-0" />
                      </div>
                      {(lead.courseOfInterest || lead.gradeOrClass) && (
                        <p className="text-[11px] text-stone-500 truncate">
                          {[lead.courseOfInterest, lead.gradeOrClass].filter(Boolean).join(' · ')}
                        </p>
                      )}
                      {lead.nextFollowUpDate && (
                        <div className="flex items-center gap-1 text-[10px] text-amber-600 font-medium bg-amber-50 px-1.5 py-0.5 rounded">
                          <Clock className="w-2.5 h-2.5 shrink-0" />
                          <span>Follow up: {lead.nextFollowUpDate}</span>
                        </div>
                      )}
                      {lead.rawInquiryText && (
                        <p className="text-[10px] text-stone-400 line-clamp-2 italic">"{lead.rawInquiryText}"</p>
                      )}
                    </motion.div>
                  ))}
                  {colLeads.length === 0 && (
                    <div className="h-full flex flex-col items-center justify-center border-2 border-dashed border-stone-100 rounded-lg py-10 px-3 text-center">
                      <p className="text-xs text-stone-400 font-medium">{emptyText.title}</p>
                      {emptyText.sub && <p className="text-[11px] text-stone-400 mt-0.5">{emptyText.sub}</p>}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white border border-stone-200 rounded-xl overflow-hidden shadow-sm overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[640px]">
            <thead>
              <tr className="bg-stone-50 text-stone-400 uppercase font-semibold text-[10px] tracking-wider border-b border-stone-200">
                <th className="p-4">Name</th>
                <th className="p-4">Contact</th>
                <th className="p-4">Course</th>
                <th className="p-4">Date</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {leads.map(lead => (
                <tr
                  key={lead.id}
                  onClick={() => { setSelectedLead(lead); setAiResult(null); }}
                  className="hover:bg-stone-50 cursor-pointer transition-colors"
                >
                  <td className="p-4 font-semibold text-stone-900">{lead.name}</td>
                  <td className="p-4 space-y-0.5 text-stone-600">
                    <p className="flex items-center gap-1"><Phone className="w-3 h-3 text-stone-400" />{lead.phone}</p>
                    <p className="flex items-center gap-1"><Mail className="w-3 h-3 text-stone-400" />{lead.email}</p>
                  </td>
                  <td className="p-4">
                    <p className="font-medium text-stone-700">{lead.courseOfInterest}</p>
                    <p className="text-[10px] text-stone-400">{lead.gradeOrClass}</p>
                  </td>
                  <td className="p-4 text-stone-500">{lead.inquiryDate}</td>
                  <td className="p-4">
                    <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] uppercase ${
                      lead.status === 'New' ? 'bg-sky-50 text-sky-700' :
                      lead.status === 'Contacted' ? 'bg-amber-50 text-amber-700' :
                      lead.status === 'Demo Scheduled' ? 'bg-indigo-50 text-indigo-700' :
                      lead.status === 'Enrolled' ? 'bg-green-50 text-green-700' : 'bg-stone-100 text-stone-500'
                    }`}>
                      {lead.status}
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    <button
                      onClick={e => { e.stopPropagation(); setSelectedLead(lead); setAiResult(null); }}
                      className="text-xs font-medium text-indigo-600 hover:underline"
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Lead Detail Slide-over */}
      {selectedLead && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-end z-40">
          <motion.div
            initial={{ x: 300, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            className="bg-white max-w-lg w-full h-full flex flex-col border-l border-stone-200 shadow-2xl p-4 sm:p-6 overflow-y-auto space-y-5"
          >
            <div className="flex justify-between items-center border-b border-stone-100 pb-4">
              <div>
                <span className="text-[9px] bg-sky-50 text-sky-700 font-bold px-2 py-0.5 rounded-full uppercase block w-max mb-1">
                  Inquiry Details
                </span>
                <h3 className="text-sm font-semibold text-stone-900">{selectedLead.name}</h3>
                <p className="text-xs text-stone-500">Inquired on {selectedLead.inquiryDate}</p>
              </div>
              <button onClick={() => setSelectedLead(null)} className="p-1.5 hover:bg-stone-100 rounded-lg text-stone-400 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Stage + Enroll */}
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="text-stone-400 font-medium py-1">Stage:</span>
              {(['New', 'Contacted', 'Demo Scheduled', 'Closed/Lost'] as const).map(st => (
                <button
                  key={st}
                  onClick={() => { onUpdateLeadStatus(selectedLead.id, st); setSelectedLead({ ...selectedLead, status: st }); }}
                  className={`px-2.5 py-1 rounded-lg font-medium border cursor-pointer transition-colors ${
                    selectedLead.status === st
                      ? 'bg-stone-900 text-white border-stone-950'
                      : 'bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100'
                  }`}
                >
                  {st}
                </button>
              ))}
              <button
                onClick={() => setIsEnrolling(true)}
                className="flex items-center gap-1 px-3 py-1 font-semibold text-white bg-green-600 hover:bg-green-700 rounded-lg shadow-sm cursor-pointer ml-auto transition-colors"
              >
                <UserPlus className="w-3 h-3" />
                Enroll
              </button>
            </div>

            {/* Contact */}
            <div className="grid grid-cols-2 gap-3 text-xs bg-stone-50 p-3.5 rounded-xl border border-stone-100">
              <div className="space-y-1">
                <span className="text-[10px] font-semibold text-stone-400 block uppercase tracking-wider">Contact</span>
                <p className="flex items-center gap-1 text-stone-700 font-medium"><Phone className="w-3 h-3 text-stone-400" /> {selectedLead.phone}</p>
                {selectedLead.email && <p className="flex items-center gap-1 text-stone-500"><Mail className="w-3 h-3 text-stone-300" /> {selectedLead.email}</p>}
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-semibold text-stone-400 block uppercase tracking-wider">Course Interest</span>
                <p className="text-stone-700 font-medium flex items-center gap-1">
                  <GraduationCap className="w-3 h-3 text-stone-400" />
                  {selectedLead.courseOfInterest}
                </p>
                <p className="text-stone-500 text-[10px]">{selectedLead.gradeOrClass}</p>
              </div>
            </div>

            {/* Original Inquiry */}
            {selectedLead.rawInquiryText && (
              <div className="space-y-2">
                <h4 className="text-[10px] font-semibold text-stone-400 uppercase tracking-wider border-b border-stone-100 pb-1">
                  Original Inquiry
                </h4>
                <div className="bg-stone-50 p-3 rounded-lg border border-stone-100 text-xs italic text-stone-600 leading-relaxed">
                  "{selectedLead.rawInquiryText}"
                </div>
                <button
                  onClick={handleAIAnalyze}
                  disabled={aiAnalyzing}
                  className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg cursor-pointer w-full justify-center transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                  {aiAnalyzing ? 'Analyzing...' : 'Analyze with AI'}
                </button>
              </div>
            )}

            {/* AI Result */}
            {aiResult && (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="p-4 bg-indigo-50/50 rounded-xl border border-indigo-100 space-y-3.5 text-xs"
              >
                <div className="flex items-center justify-between">
                  <h5 className="font-semibold text-indigo-900 flex items-center gap-1 text-xs">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                    AI Inquiry Analysis
                  </h5>
                  <span className="text-[9px] bg-indigo-100 text-indigo-800 font-bold px-2 py-0.5 rounded">AI Extracted</span>
                </div>
                <div className="grid grid-cols-3 gap-2 bg-white p-2.5 rounded-lg border border-indigo-100/50 text-[11px]">
                  <div>
                    <span className="text-stone-400 block font-medium">Student Level</span>
                    <span className="font-bold text-stone-800">{aiResult.gradeExtract}</span>
                  </div>
                  <div>
                    <span className="text-stone-400 block font-medium">Interest Area</span>
                    <span className="font-bold text-stone-800">{aiResult.subjectExtract}</span>
                  </div>
                  <div>
                    <span className="text-stone-400 block font-medium">Preferred Time</span>
                    <span className="font-bold text-stone-800 truncate block">{aiResult.timingExtract}</span>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <span className="text-[10px] text-stone-500 font-bold uppercase block tracking-wider">Suggested Batches</span>
                  <div className="space-y-1">
                    {aiResult.suggestedBatchIds.map(bId => {
                      const b = batches.find(x => x.id === bId);
                      return b ? (
                        <div key={bId} className="flex items-center justify-between p-2 bg-white rounded-lg border border-indigo-100/40 text-[11px]">
                          <span className="font-semibold text-stone-800">{b.name}</span>
                          <span className="text-stone-400">{b.timings}</span>
                        </div>
                      ) : null;
                    })}
                    {aiResult.suggestedBatchIds.length === 0 && (
                      <p className="text-[11px] text-stone-400 italic">No matching batches found.</p>
                    )}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] text-indigo-900 font-bold uppercase tracking-wider">Suggested Response</span>
                    <button onClick={handleCopyResponse} className="text-indigo-600 hover:text-indigo-800 flex items-center gap-1 font-semibold text-[10px] cursor-pointer">
                      {copiedResponse ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />}
                      {copiedResponse ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <div className="bg-white p-3 rounded-lg border border-indigo-100 text-[11px] text-stone-700 leading-relaxed max-h-[160px] overflow-y-auto whitespace-pre-wrap">
                    {aiResult.suggestedResponse}
                  </div>
                </div>
              </motion.div>
            )}

            {/* Follow-up Notes */}
            <div className="space-y-3 flex-1 flex flex-col">
              <h4 className="text-[10px] font-semibold text-stone-400 uppercase tracking-wider border-b border-stone-100 pb-1">
                Follow-up Notes
              </h4>
              <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1 text-xs">
                {selectedLead.followUpNotes.map((note, index) => (
                  <div key={index} className="p-2.5 bg-stone-50 rounded-lg border border-stone-100 text-stone-600 leading-relaxed text-[11px]">
                    {note}
                  </div>
                ))}
                {selectedLead.followUpNotes.length === 0 && (
                  <p className="text-[11px] text-stone-400 italic">No notes yet.</p>
                )}
              </div>
              <form onSubmit={handleAddNote} className="flex gap-2 pt-2 border-t border-stone-100 mt-auto">
                <input
                  type="text"
                  required
                  placeholder="Add a follow-up note..."
                  value={newNoteText}
                  onChange={e => setNewNoteText(e.target.value)}
                  className="flex-1 p-2 border border-stone-200 rounded-lg text-xs placeholder-stone-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
                <button type="submit" className="px-3 py-2 bg-stone-900 hover:bg-stone-800 text-white font-semibold rounded-lg text-xs cursor-pointer">
                  Add
                </button>
              </form>
            </div>

            {/* Delete */}
            <div className="pt-3 border-t border-stone-100">
              <button
                onClick={() =>
                  showConfirm(
                    `Delete inquiry for ${selectedLead.name}?`,
                    () => { onDeleteLead(selectedLead.id); setSelectedLead(null); showToast('Inquiry deleted.', 'success'); },
                    { description: 'This will permanently remove this lead from the pipeline.', confirmLabel: 'Delete' }
                  )
                }
                className="flex items-center justify-center gap-1.5 px-3 py-2 text-rose-600 hover:bg-rose-50 rounded-lg text-xs font-medium w-full border border-rose-200 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Inquiry
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Enroll Overlay */}
      {isEnrolling && selectedLead && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-xl border border-stone-200 max-w-sm w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex justify-between items-center border-b border-stone-100 pb-3">
              <h3 className="text-sm font-semibold text-stone-900">Enroll {selectedLead.name}</h3>
              <button onClick={() => setIsEnrolling(false)} className="p-1 hover:bg-stone-100 rounded-lg text-stone-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-stone-500">Assign them to a batch to complete enrollment:</p>
            <div>
              <label className="text-xs font-medium text-stone-600 block mb-1">Select Batch</label>
              <select
                value={enrollBatchId}
                onChange={e => setEnrollBatchId(e.target.value)}
                className="w-full p-2 border border-stone-200 rounded-lg text-xs bg-white text-stone-800 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              >
                <option value="">-- Choose a batch --</option>
                {batches.map(b => <option key={b.id} value={b.id}>{b.name} ({b.tutor})</option>)}
              </select>
            </div>
            <div className="flex justify-end gap-2 border-t border-stone-100 pt-3 text-xs">
              <button onClick={() => setIsEnrolling(false)} className="px-3 py-2 border border-stone-200 text-stone-600 rounded-lg">Cancel</button>
              <button
                onClick={handleEnrollConfirm}
                disabled={!enrollBatchId}
                className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg disabled:bg-stone-200 disabled:cursor-not-allowed"
              >
                Complete Enrollment
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Excel Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-xl border border-stone-200 max-w-lg w-full shadow-2xl p-6 space-y-4"
          >
            <div className="flex justify-between items-center border-b border-stone-100 pb-3">
              <div>
                <h3 className="text-sm font-semibold text-stone-900">Import Leads from Excel</h3>
                {!importError && (
                  <p className="text-xs text-stone-500 mt-0.5">{importPreview.filter(r => r.selected).length} of {importPreview.length} leads selected</p>
                )}
              </div>
              <button onClick={() => { setShowImportModal(false); setImportPreview([]); setImportError(''); }} className="p-1 hover:bg-stone-100 rounded-lg text-stone-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            {importError ? (
              <div className="flex gap-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                <p className="text-xs text-red-700 whitespace-pre-line">{importError}</p>
              </div>
            ) : (
              <>
                <div className="max-h-72 overflow-y-auto space-y-1.5 pr-1">
                  {importPreview.map((row, idx) => (
                    <label key={idx} className="flex items-center gap-3 p-2.5 rounded-lg border border-stone-100 hover:bg-stone-50 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={row.selected}
                        onChange={e => setImportPreview(prev => prev.map((r, i) => i === idx ? { ...r, selected: e.target.checked } : r))}
                        className="accent-indigo-600 w-3.5 h-3.5 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-stone-900 truncate">{row.name}</p>
                        <p className="text-[11px] text-stone-500">{row.phone}</p>
                      </div>
                    </label>
                  ))}
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setImportPreview(prev => prev.map(r => ({ ...r, selected: true })))}
                    className="text-[11px] text-indigo-600 hover:underline"
                  >
                    Select all
                  </button>
                  <span className="text-stone-300 text-xs">·</span>
                  <button
                    type="button"
                    onClick={() => setImportPreview(prev => prev.map(r => ({ ...r, selected: false })))}
                    className="text-[11px] text-stone-500 hover:underline"
                  >
                    Deselect all
                  </button>
                </div>
              </>
            )}

            <div className="flex justify-end gap-2 border-t border-stone-100 pt-3">
              <button
                type="button"
                onClick={() => { setShowImportModal(false); setImportPreview([]); setImportError(''); }}
                className="px-4 py-2 text-xs border border-stone-200 text-stone-600 rounded-lg hover:bg-stone-50"
              >
                Cancel
              </button>
              {!importError && (
                <button
                  type="button"
                  onClick={handleImportConfirm}
                  disabled={isImporting || importPreview.filter(r => r.selected).length === 0}
                  className="px-4 py-2 text-xs bg-emerald-600 text-white font-semibold rounded-lg hover:bg-emerald-700 disabled:bg-stone-200 disabled:cursor-not-allowed"
                >
                  {isImporting ? 'Importing…' : `Import ${importPreview.filter(r => r.selected).length} Leads`}
                </button>
              )}
            </div>
          </motion.div>
        </div>
      )}

      {/* Add Lead Modal */}
      {isAddingLead && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-xl border border-stone-200 max-w-md w-full shadow-2xl p-6 space-y-4"
          >
            <div className="flex justify-between items-center border-b border-stone-100 pb-3">
              <h3 className="text-sm font-semibold text-stone-900">Add New Inquiry</h3>
              <button onClick={() => setIsAddingLead(false)} className="p-1 hover:bg-stone-100 rounded-lg text-stone-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Import from Excel shortcut */}
            <button
              type="button"
              onClick={() => { setIsAddingLead(false); fileInputRef.current?.click(); }}
              className="w-full flex items-center gap-3 p-3 rounded-lg border border-dashed border-emerald-300 bg-emerald-50 hover:bg-emerald-100 transition-colors text-left"
            >
              <FileSpreadsheet className="w-5 h-5 text-emerald-600 shrink-0" />
              <div>
                <p className="text-xs font-semibold text-emerald-800">Import from Excel / Meta Ads sheet</p>
                <p className="text-[11px] text-emerald-600 mt-0.5">Upload .xlsx file to bulk-add leads automatically</p>
              </div>
            </button>

            <div className="flex items-center gap-2">
              <div className="flex-1 h-px bg-stone-100" />
              <span className="text-[11px] text-stone-400 font-medium">or add manually</span>
              <div className="flex-1 h-px bg-stone-100" />
            </div>

            <form onSubmit={handleSubmitAddLead} className="space-y-3">
              <div>
                <label className="text-xs font-medium text-stone-600 block mb-1">Parent / Student Name *</label>
                <input type="text" required value={formName} onChange={e => setFormName(e.target.value)} placeholder="e.g. Rajesh Sharma" className={inputCls} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-stone-600 block mb-1">Phone *</label>
                  <input type="text" required value={formPhone} onChange={e => setFormPhone(e.target.value)} placeholder="+91 98765 43210" className={inputCls} />
                </div>
                <div>
                  <label className="text-xs font-medium text-stone-600 block mb-1">Email</label>
                  <input type="email" value={formEmail} onChange={e => setFormEmail(e.target.value)} placeholder="rajesh@example.com" className={inputCls} />
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-stone-600 block mb-1">Inquiry Message</label>
                <textarea value={formInquiryText} onChange={e => setFormInquiryText(e.target.value)} placeholder="Paste or type the inquiry details here..." rows={3} className={inputCls} />
              </div>
              <div>
                <label className="text-xs font-medium text-stone-600 block mb-1">Next Follow-up Date</label>
                <input type="date" value={formNextFollowUp} onChange={e => setFormNextFollowUp(e.target.value)} className={inputCls} />
              </div>
              <div className="flex justify-end gap-2 border-t border-stone-100 pt-3">
                <button type="button" onClick={() => setIsAddingLead(false)} className="px-4 py-2 text-xs border border-stone-200 text-stone-600 rounded-lg hover:bg-stone-50">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700">Save Inquiry</button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
