/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  Sparkles,
  Copy,
  Check,
  FileText,
  MessageSquare,
  Mail,
  AlertTriangle,
} from 'lucide-react';
import { Student, Batch, AttendanceRecord } from '../types';
import { useTenant } from '../contexts/TenantContext';
import { useToast } from './Toast';

interface AICenterProps {
  students: Student[];
  batches: Batch[];
  attendance: AttendanceRecord[];
  onLogActivity: (message: string, type: 'ai' | 'student') => void;
}

export default function AICenter({ students, batches, attendance, onLogActivity }: AICenterProps) {
  const { showToast } = useToast();
  const { tenant } = useTenant();

  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [customComments, setCustomComments] = useState('');
  const [loading, setLoading] = useState(false);
  const [draftedMessage, setDraftedMessage] = useState('');
  const [copied, setCopied] = useState(false);
  const [isAiConfigured, setIsAiConfigured] = useState<boolean | null>(null);

  useEffect(() => {
    fetch('/api/crm/ai-status')
      .then(res => res.json())
      .then(data => setIsAiConfigured(data.configured))
      .catch(() => setIsAiConfigured(false));
  }, []);

  const selectedStudent = students.find(s => s.id === selectedStudentId);

  const getStudentStats = (studentId: string) => {
    const studentLessons = attendance.filter(r => r.attendanceMap[studentId] !== undefined);
    const presentCount = studentLessons.filter(
      r => r.attendanceMap[studentId] === 'Present' || r.attendanceMap[studentId] === 'Late'
    ).length;
    const rate = studentLessons.length > 0 ? Math.round((presentCount / studentLessons.length) * 100) : 100;
    const batchNames =
      students.find(s => s.id === studentId)?.enrolledBatches.map(bId => batches.find(b => b.id === bId)?.name || '').filter(Boolean) || [];
    return { attendanceRate: rate, batchNames };
  };

  const handleGenerateUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentId) { showToast('Please select a student first.', 'error'); return; }
    setLoading(true);
    setDraftedMessage('');
    const stats = getStudentStats(selectedStudentId);
    try {
      const response = await fetch('/api/crm/generate-message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // institutionName is included for demo display purposes only.
        // The backend must derive institution identity from the authenticated
        // tenant context — never trust this value for authorization.
        body: JSON.stringify({
          student: selectedStudent,
          batchNames: stats.batchNames,
          attendanceRate: stats.attendanceRate,
          customComments,
          institutionName: tenant.legalName,
        }),
      });
      const data = await response.json();
      if (data.success) {
        setDraftedMessage(data.message);
        onLogActivity(`Drafted parent update for ${selectedStudent?.name} via Gemini AI`, 'ai');
      } else {
        showToast('AI error: ' + (data.error || 'Failed to generate. Check GEMINI_API_KEY.'), 'error');
      }
    } catch (err: any) {
      showToast('Failed to connect to AI service.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (!draftedMessage) return;
    navigator.clipboard.writeText(draftedMessage);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    showToast('Message copied to clipboard.', 'success');
  };

  const handleSimulateSend = (channel: 'email' | 'whatsapp') => {
    if (!draftedMessage || !selectedStudent) return;
    navigator.clipboard.writeText(draftedMessage);
    showToast(
      `Message copied — send it to ${selectedStudent.parentName} via ${channel === 'whatsapp' ? 'WhatsApp' : 'Email'}.`,
      'success'
    );
    onLogActivity(`Copied message for ${selectedStudent.parentName} (${selectedStudent.name})`, 'student');
  };

  const inputCls = 'w-full p-2.5 border border-stone-200 rounded-lg text-xs text-stone-800 focus:outline-none focus:ring-1 focus:ring-indigo-500';
  const labelCls = 'text-xs font-medium text-stone-600 block mb-1';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              <h2 className="text-sm font-semibold text-stone-900">AI Communications</h2>
            </div>
            <p className="text-xs text-stone-500 max-w-2xl">
              Draft personalized parent updates using our server-side Gemini AI model. Select a student, add tutor notes, and generate a professional message ready to send.
            </p>
          </div>
          {isAiConfigured === false && (
            <div className="flex items-center gap-1.5 p-2.5 bg-amber-50 text-amber-700 rounded-lg text-xs border border-amber-200 font-medium shrink-0">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>Gemini API key not configured. AI features unavailable.</span>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Parameters Form */}
        <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm space-y-4">
          <h3 className="text-sm font-semibold text-stone-900 flex items-center gap-1.5 pb-3 border-b border-stone-100">
            <FileText className="w-4 h-4 text-stone-400" />
            Message Parameters
          </h3>

          <form onSubmit={handleGenerateUpdate} className="space-y-4">
            <div>
              <label className={labelCls}>Select Student *</label>
              <select
                required
                value={selectedStudentId}
                onChange={e => { setSelectedStudentId(e.target.value); setDraftedMessage(''); }}
                className={inputCls}
              >
                <option value="">-- Choose student --</option>
                {students.filter(s => s.status === 'Active').map(s => (
                  <option key={s.id} value={s.id}>{s.name} ({s.gradeOrClass})</option>
                ))}
              </select>
            </div>

            {selectedStudent && (
              <motion.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-3 bg-stone-50 rounded-lg border border-stone-100 space-y-2"
              >
                <span className="text-[10px] font-semibold text-stone-400 uppercase tracking-wider block">
                  Auto-filled from profile:
                </span>
                {(() => {
                  const stats = getStudentStats(selectedStudent.id);
                  return (
                    <div className="space-y-1.5 text-xs">
                      <div className="flex justify-between">
                        <span className="text-stone-500">Guardian:</span>
                        <span className="font-semibold text-stone-800">{selectedStudent.parentName}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-stone-500">Attendance Rate:</span>
                        <span className={`font-semibold ${stats.attendanceRate >= 85 ? 'text-green-600' : 'text-amber-500'}`}>
                          {stats.attendanceRate}%
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-stone-500">Enrolled Batches:</span>
                        <span className="font-semibold text-indigo-700 max-w-[180px] truncate text-right">
                          {stats.batchNames.join(', ') || 'None'}
                        </span>
                      </div>
                    </div>
                  );
                })()}
              </motion.div>
            )}

            <div>
              <label className={labelCls}>Tutor Comments & Focus Areas</label>
              <textarea
                value={customComments}
                onChange={e => setCustomComments(e.target.value)}
                placeholder="e.g. Scored 94% on chemical bonding test. Needs to improve algebraic signs. Excelling in classroom discussions..."
                rows={4}
                className={inputCls}
              />
              <p className="text-[10px] text-stone-400 mt-1">These will be blended with the student profile by Gemini AI.</p>
            </div>

            <button
              type="submit"
              disabled={loading || !selectedStudentId}
              className="flex items-center justify-center gap-1.5 py-2.5 px-4 bg-stone-900 hover:bg-stone-800 text-white font-semibold rounded-lg shadow w-full cursor-pointer disabled:bg-stone-300 disabled:cursor-not-allowed transition-colors text-xs"
            >
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              {loading ? 'Generating...' : 'Generate Message'}
            </button>
          </form>
        </div>

        {/* Output Panel */}
        <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm flex flex-col h-[460px]">
          <div className="flex items-center justify-between pb-3 border-b border-stone-100 mb-3 shrink-0">
            <h3 className="text-sm font-semibold text-stone-900 flex items-center gap-1.5">
              <MessageSquare className="w-4 h-4 text-stone-400" />
              Generated Message
            </h3>
            {draftedMessage && (
              <button
                onClick={handleCopy}
                className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-stone-600 hover:text-stone-900 bg-stone-50 hover:bg-stone-100 border border-stone-200 rounded-lg transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto text-xs leading-relaxed text-stone-700 whitespace-pre-wrap">
            {draftedMessage ? (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                {draftedMessage}
              </motion.div>
            ) : loading ? (
              <div className="h-full flex flex-col items-center justify-center text-stone-400 space-y-3">
                <div className="w-6 h-6 border-2 border-stone-200 border-t-indigo-500 rounded-full animate-spin" />
                <p className="text-xs">Generating message...</p>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center space-y-2 p-6">
                <Sparkles className="w-10 h-10 text-stone-200" />
                <p className="text-sm font-medium text-stone-400">Ready to draft</p>
                <p className="text-xs text-stone-400 max-w-xs">
                  Select a student and click Generate to draft a personalized parent update.
                </p>
              </div>
            )}
          </div>

          {draftedMessage && (
            <motion.div
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              className="pt-3 border-t border-stone-100 grid grid-cols-2 gap-2 shrink-0 mt-3"
            >
              <button
                onClick={() => handleSimulateSend('whatsapp')}
                className="flex items-center justify-center gap-1.5 py-2 rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                Copy for WhatsApp
              </button>
              <button
                onClick={() => handleSimulateSend('email')}
                className="flex items-center justify-center gap-1.5 py-2 rounded-lg border border-stone-200 text-stone-700 hover:bg-stone-50 text-xs font-semibold transition-colors cursor-pointer"
              >
                <Mail className="w-3.5 h-3.5" />
                Copy for Email
              </button>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
