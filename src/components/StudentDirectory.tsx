/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  Search,
  Plus,
  Edit,
  UserX,
  CheckCircle,
  XCircle,
  Mail,
  Phone,
  User,
  ClipboardList,
  X,
} from 'lucide-react';
import { Student, Batch, AttendanceRecord, Invoice, StudentCreateInput } from '../types';
import { useToast } from './Toast';
import { formatINR } from '../utils/format';

interface StudentDirectoryProps {
  students: Student[];
  batches: Batch[];
  attendance: AttendanceRecord[];
  invoices: Invoice[];
  onAddStudent: (student: StudentCreateInput) => void;
  onEditStudent: (student: Student) => void;
  onDeleteStudent: (id: string) => void;
  onMarkAttendance: (
    batchId: string,
    date: string,
    map: { [studentId: string]: 'Present' | 'Absent' | 'Late' | 'Excused' }
  ) => void;
}

const GRADE_OPTIONS = [
  'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10',
  'Class 11', 'Class 12', 'JEE Foundation', 'NEET Foundation',
  'Degree 1st Year', 'Degree 2nd Year',
];

export default function StudentDirectory({
  students,
  batches,
  attendance,
  invoices,
  onAddStudent,
  onEditStudent,
  onDeleteStudent,
  onMarkAttendance,
}: StudentDirectoryProps) {
  const { showToast, showConfirm } = useToast();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Inactive'>('All');
  const [batchFilter, setBatchFilter] = useState<string>('All');

  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isMarkingAttendance, setIsMarkingAttendance] = useState(false);

  const [attBatchId, setAttBatchId] = useState('');
  const [attDate, setAttDate] = useState(new Date().toISOString().split('T')[0]);
  const [attMap, setAttMap] = useState<{ [studentId: string]: 'Present' | 'Absent' | 'Late' | 'Excused' }>({});

  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formParentName, setFormParentName] = useState('');
  const [formParentPhone, setFormParentPhone] = useState('');
  const [formParentEmail, setFormParentEmail] = useState('');
  const [formGrade, setFormGrade] = useState('Class 10');
  const [formStatus, setFormStatus] = useState<'Active' | 'Inactive'>('Active');
  const [formNotes, setFormNotes] = useState('');
  const [formEnrolledBatches, setFormEnrolledBatches] = useState<string[]>([]);

  const detailRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (selectedStudent && window.innerWidth < 768) {
      setTimeout(() => detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    }
  }, [selectedStudent]);

  const filteredStudents = students.filter(student => {
    const matchesSearch =
      student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.parentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'All' || student.status === statusFilter;
    const matchesBatch = batchFilter === 'All' || student.enrolledBatches.includes(batchFilter);
    return matchesSearch && matchesStatus && matchesBatch;
  });

  const handleOpenAdd = () => {
    setFormName(''); setFormPhone(''); setFormGrade(''); setFormNotes('');
    setIsAdding(true);
  };

  const handleOpenEdit = (student: Student) => {
    setFormName(student.name); setFormEmail(student.email); setFormPhone(student.phone);
    setFormParentName(student.parentName); setFormParentPhone(student.parentPhone);
    setFormParentEmail(student.parentEmail || ''); setFormGrade(student.gradeOrClass);
    setFormStatus(student.status); setFormNotes(student.notes || '');
    setFormEnrolledBatches(student.enrolledBatches);
    setIsEditing(true);
    setSelectedStudent(student);
  };

  const handleSubmitAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formPhone.trim()) {
      showToast('Name and Mobile Number are required.', 'error');
      return;
    }
    onAddStudent({
      name: formName.trim(),
      phone: formPhone.trim(),
      email: '',
      parentName: formName.trim(),
      parentPhone: formPhone.trim(),
      parentEmail: undefined,
      status: 'Active',
      gradeOrClass: formGrade || 'Not specified',
      notes: formNotes.trim() || undefined,
      enrolledBatches: [],
    });
    setIsAdding(false);
    showToast(`${formName} enrolled successfully.`, 'success');
  };

  const handleSubmitEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    onEditStudent({
      ...selectedStudent,
      name: formName, email: formEmail, phone: formPhone,
      parentName: formParentName, parentPhone: formParentPhone, parentEmail: formParentEmail,
      status: formStatus, gradeOrClass: formGrade, notes: formNotes, enrolledBatches: formEnrolledBatches,
    });
    setIsEditing(false);
    setSelectedStudent(null);
    showToast('Student profile updated.', 'success');
  };

  const handleToggleFormBatch = (batchId: string) => {
    if (formEnrolledBatches.includes(batchId)) {
      setFormEnrolledBatches(formEnrolledBatches.filter(id => id !== batchId));
    } else {
      setFormEnrolledBatches([...formEnrolledBatches, batchId]);
    }
  };

  const handleOpenAttendance = (batchId: string) => {
    setAttBatchId(batchId);
    const batchStudents = students.filter(s => s.enrolledBatches.includes(batchId) && s.status === 'Active');
    const initialMap: { [studentId: string]: 'Present' | 'Absent' | 'Late' | 'Excused' } = {};
    batchStudents.forEach(s => { initialMap[s.id] = 'Present'; });
    setAttMap(initialMap);
    setIsMarkingAttendance(true);
  };

  const handleSubmitAttendance = (e: React.FormEvent) => {
    e.preventDefault();
    if (!attBatchId || !attDate) return;
    onMarkAttendance(attBatchId, attDate, attMap);
    setIsMarkingAttendance(false);
    showToast('Attendance saved successfully.', 'success');
  };

  const getStudentStats = (studentId: string) => {
    const studentLessons = attendance.filter(r => r.attendanceMap[studentId] !== undefined);
    const presentCount = studentLessons.filter(
      r => r.attendanceMap[studentId] === 'Present' || r.attendanceMap[studentId] === 'Late'
    ).length;
    const rate = studentLessons.length > 0 ? Math.round((presentCount / studentLessons.length) * 100) : null;
    const studentInvoices = invoices.filter(inv => inv.studentId === studentId);
    const totalBilled = studentInvoices.reduce((sum, inv) => sum + inv.amount, 0);
    const totalPaid = studentInvoices.reduce(
      (sum, inv) => sum + (inv.status === 'Paid' ? inv.amount : inv.paidAmount),
      0
    );
    const outstanding = totalBilled - totalPaid;
    return { lessonsCount: studentLessons.length, attendanceRate: rate, totalBilled, totalPaid, outstanding, studentInvoices };
  };

  const inputCls = 'w-full p-2 border border-stone-200 rounded-lg text-xs text-stone-800 focus:outline-none focus:ring-1 focus:ring-indigo-500';
  const labelCls = 'text-xs font-medium text-stone-600 block mb-1';

  return (
    <div className="space-y-6">
      {/* Search and Action Bar */}
      <div className="bg-white border border-stone-200 rounded-xl p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:max-w-xs">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            id="student-search-input"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder="Search students, parents, email..."
            className="w-full pl-8 pr-4 py-2 border border-stone-200 rounded-lg text-xs text-stone-800 placeholder-stone-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <div className="flex items-center gap-1 border border-stone-200 rounded-lg p-1 bg-stone-50">
            <span className="text-[10px] uppercase tracking-wider font-semibold text-stone-400 px-1">Status:</span>
            {(['All', 'Active', 'Inactive'] as const).map(status => (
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
          <select
            value={batchFilter}
            onChange={e => setBatchFilter(e.target.value)}
            className="px-3 py-1.5 text-xs font-medium border border-stone-200 bg-white text-stone-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="All">All Batches</option>
            {batches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
          <button
            onClick={handleOpenAdd}
            id="btn-add-student-profile"
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm transition-colors cursor-pointer sm:ml-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            Enroll Student
          </button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Student List */}
        <div className="md:col-span-2 space-y-4">
          <div className="bg-white border border-stone-200 rounded-xl overflow-hidden shadow-sm">
            <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between bg-stone-50/50">
              <h3 className="text-sm font-semibold text-stone-900">Student Directory</h3>
              <span className="text-[10px] bg-stone-200 text-stone-700 font-bold px-2 py-0.5 rounded-full uppercase">
                {filteredStudents.length} matching
              </span>
            </div>
            <div className="divide-y divide-stone-100 max-h-[550px] overflow-y-auto">
              {filteredStudents.map(student => {
                const stats = getStudentStats(student.id);
                return (
                  <div
                    key={student.id}
                    onClick={() => setSelectedStudent(student)}
                    className={`p-4 hover:bg-stone-50 cursor-pointer transition-colors flex items-center justify-between gap-4 ${
                      selectedStudent?.id === student.id
                        ? 'bg-indigo-50/40 border-l-4 border-indigo-500 pl-3'
                        : ''
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-sm font-semibold text-stone-900">{student.name}</h4>
                        <span className="text-[10px] text-stone-500 font-medium px-1.5 py-0.5 bg-stone-100 rounded-full">
                          {student.gradeOrClass}
                        </span>
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded uppercase ${
                          student.status === 'Active' ? 'bg-green-50 text-green-700' : 'bg-stone-100 text-stone-500'
                        }`}>
                          {student.status}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-500">
                        <span className="flex items-center gap-1">
                          <User className="w-3 h-3 text-stone-400" />
                          {student.parentName}
                        </span>
                        <span className="flex items-center gap-1">
                          <Phone className="w-3 h-3 text-stone-400" />
                          {student.parentPhone}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 text-right shrink-0">
                      <div>
                        <span className="text-[10px] font-medium text-stone-400 uppercase tracking-wider block">Attendance</span>
                        <span className={`text-xs font-bold ${
                          stats.attendanceRate === null ? 'text-stone-400' :
                          stats.attendanceRate >= 85 ? 'text-green-600' : stats.attendanceRate >= 70 ? 'text-amber-500' : 'text-rose-600'
                        }`}>
                          {stats.attendanceRate === null ? '—' : `${stats.attendanceRate}%`}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] font-medium text-stone-400 uppercase tracking-wider block">Outstanding</span>
                        <span className={`text-xs font-bold ${stats.outstanding > 0 ? 'text-rose-600' : 'text-stone-400'}`}>
                          {formatINR(stats.outstanding)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
              {filteredStudents.length === 0 && (
                <div className="p-10 text-center text-stone-400">
                  <XCircle className="w-10 h-10 mx-auto text-stone-200 mb-3" />
                  <p className="text-sm font-semibold text-stone-600">No students found</p>
                  <p className="text-xs mt-1">Try widening your filters or search terms.</p>
                </div>
              )}
            </div>
          </div>

          {/* Attendance */}
          <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm">
            <h4 className="text-sm font-semibold text-stone-900 mb-3">Record Daily Attendance</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {batches.map(b => (
                <div key={b.id} className="p-3.5 bg-stone-50 rounded-lg border border-stone-100 flex items-center justify-between">
                  <div>
                    <h5 className="text-xs font-semibold text-stone-800">{b.name}</h5>
                    <p className="text-[10px] text-stone-500 mt-0.5">{b.timings} · {b.daysOfWeek.join(', ')}</p>
                  </div>
                  <button
                    onClick={() => handleOpenAttendance(b.id)}
                    className="px-3 py-1.5 bg-stone-900 hover:bg-stone-800 text-[10px] font-semibold text-white rounded-lg cursor-pointer transition-colors"
                  >
                    Mark
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Detail Panel */}
        <div ref={detailRef}>
          {selectedStudent ? (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm space-y-5 md:sticky md:top-4"
            >
              <div className="flex justify-between items-start border-b border-stone-100 pb-4">
                <div>
                  <span className="text-[9px] bg-indigo-50 text-indigo-700 font-bold px-2 py-0.5 rounded-full uppercase block w-max mb-1">
                    Student Profile
                  </span>
                  <h3 className="text-sm font-semibold text-stone-900">{selectedStudent.name}</h3>
                  <p className="text-xs text-stone-500">{selectedStudent.gradeOrClass} · Joined {selectedStudent.joinDate}</p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleOpenEdit(selectedStudent)}
                    className="p-1.5 hover:bg-stone-100 text-stone-500 rounded-lg transition-colors"
                    title="Edit Profile"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() =>
                      showConfirm(
                        `Withdraw ${selectedStudent.name}?`,
                        () => {
                          onDeleteStudent(selectedStudent.id);
                          setSelectedStudent(null);
                          showToast(`${selectedStudent.name} marked as Inactive.`, 'success');
                        },
                        {
                          description:
                            'This will mark them as Inactive. Their records and invoice history will be preserved. You can reactivate via Edit Profile.',
                          confirmLabel: 'Mark Inactive',
                        }
                      )
                    }
                    className="p-1.5 hover:bg-rose-50 text-stone-400 hover:text-rose-600 rounded-lg transition-colors"
                    title="Mark as Inactive"
                  >
                    <UserX className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {(() => {
                const stats = getStudentStats(selectedStudent.id);
                return (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-3 bg-stone-50 rounded-lg border border-stone-100">
                        <span className="text-[10px] font-semibold text-stone-400 block uppercase tracking-wider">Attendance</span>
                        <span className="text-base font-bold text-stone-800 block mt-0.5">{stats.lessonsCount} classes</span>
                        <span className="text-xs text-stone-500 block mt-0.5">
                          {stats.attendanceRate === null ? 'No classes yet' : `${stats.attendanceRate}% rate`}
                        </span>
                      </div>
                      <div className="p-3 bg-stone-50 rounded-lg border border-stone-100">
                        <span className="text-[10px] font-semibold text-stone-400 block uppercase tracking-wider">Outstanding</span>
                        <span className={`text-base font-bold block mt-0.5 ${stats.outstanding > 0 ? 'text-rose-600' : 'text-stone-800'}`}>
                          {formatINR(stats.outstanding)}
                        </span>
                        <span className="text-xs text-stone-500 block mt-0.5">Paid {formatINR(stats.totalPaid)}</span>
                      </div>
                    </div>

                    <div className="space-y-2 text-xs">
                      <h4 className="text-[10px] font-semibold text-stone-400 uppercase tracking-wider border-b border-stone-100 pb-1">
                        Guardian & Contacts
                      </h4>
                      <div className="space-y-1.5 text-stone-600">
                        <p className="flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-stone-400" />
                          <span className="font-semibold text-stone-800">{selectedStudent.parentName}</span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-stone-400" />
                          {selectedStudent.parentPhone}
                        </p>
                        {selectedStudent.parentEmail && (
                          <p className="flex items-center gap-1.5">
                            <Mail className="w-3.5 h-3.5 text-stone-400" />
                            {selectedStudent.parentEmail}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-[10px] font-semibold text-stone-400 uppercase tracking-wider border-b border-stone-100 pb-1">
                        Enrolled Batches
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedStudent.enrolledBatches.map(bId => {
                          const batch = batches.find(b => b.id === bId);
                          return batch ? (
                            <span key={bId} className="px-2 py-1 bg-indigo-50 border border-indigo-100 text-indigo-700 rounded text-[11px] font-medium">
                              {batch.name}
                            </span>
                          ) : null;
                        })}
                        {selectedStudent.enrolledBatches.length === 0 && (
                          <p className="text-xs text-stone-400 italic">No batches. Use Edit to add.</p>
                        )}
                      </div>
                    </div>

                    {selectedStudent.notes && (
                      <div className="space-y-1.5 text-xs">
                        <h4 className="text-[10px] font-semibold text-stone-400 uppercase tracking-wider border-b border-stone-100 pb-1">
                          Notes
                        </h4>
                        <p className="text-stone-600 bg-stone-50 p-2.5 rounded-lg italic leading-relaxed border border-stone-100">
                          {selectedStudent.notes}
                        </p>
                      </div>
                    )}

                    <div className="space-y-2">
                      <h4 className="text-[10px] font-semibold text-stone-400 uppercase tracking-wider border-b border-stone-100 pb-1">
                        Invoices
                      </h4>
                      <div className="space-y-1.5 max-h-[120px] overflow-y-auto pr-1">
                        {stats.studentInvoices.map(inv => (
                          <div key={inv.id} className="flex justify-between text-xs border-b border-stone-50 pb-1">
                            <span className="text-stone-600">{inv.billingPeriod}</span>
                            <div className="flex items-center gap-1.5">
                              <span className="font-semibold text-stone-800">{formatINR(inv.amount)}</span>
                              <span className={`px-1.5 rounded-full font-semibold uppercase text-[9px] ${
                                inv.status === 'Paid' ? 'bg-green-50 text-green-700' :
                                inv.status === 'Partial' ? 'bg-amber-50 text-amber-600' : 'bg-rose-50 text-rose-600'
                              }`}>
                                {inv.status}
                              </span>
                            </div>
                          </div>
                        ))}
                        {stats.studentInvoices.length === 0 && (
                          <p className="text-xs text-stone-400 italic">No invoices issued.</p>
                        )}
                      </div>
                    </div>
                  </>
                );
              })()}
            </motion.div>
          ) : (
            <div className="bg-stone-50 border border-dashed border-stone-300 rounded-xl p-8 text-center text-stone-400 sticky top-4">
              <ClipboardList className="w-10 h-10 mx-auto text-stone-300 mb-3" />
              <h3 className="text-sm font-medium text-stone-600">Select a Student</h3>
              <p className="text-xs mt-1">Click any student to view their profile, attendance, and invoices.</p>
            </div>
          )}
        </div>
      </div>

      {/* Add Student Modal */}
      {isAdding && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-xl border border-stone-200 max-w-sm w-full shadow-2xl p-6 space-y-4"
          >
            <div className="flex justify-between items-center border-b border-stone-100 pb-3">
              <h3 className="text-sm font-semibold text-stone-900">Enroll New Student</h3>
              <button onClick={() => setIsAdding(false)} className="p-1 hover:bg-stone-100 rounded-lg text-stone-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmitAdd} className="space-y-3">
              <div>
                <label className={labelCls}>Full Name *</label>
                <input
                  type="text" required autoFocus
                  value={formName} onChange={e => setFormName(e.target.value)}
                  placeholder="e.g. Arjun Sharma"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Mobile Number *</label>
                <input
                  type="tel" required
                  value={formPhone} onChange={e => setFormPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Education <span className="text-stone-400 font-normal">(optional)</span></label>
                <input
                  type="text"
                  value={formGrade} onChange={e => setFormGrade(e.target.value)}
                  placeholder="e.g. MBA, M.Tech, B.Tech, BBA..."
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Work Experience <span className="text-stone-400 font-normal">(optional)</span></label>
                <textarea
                  value={formNotes} onChange={e => setFormNotes(e.target.value)}
                  placeholder="e.g. 2 years as software developer at TCS..."
                  rows={2}
                  className={inputCls}
                />
              </div>
              <div className="flex justify-end gap-2 border-t border-stone-100 pt-3">
                <button type="button" onClick={() => setIsAdding(false)} className="px-4 py-2 text-xs border border-stone-200 text-stone-600 rounded-lg hover:bg-stone-50">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700">Enroll Student</button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* Edit Student Modal */}
      {isEditing && selectedStudent && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-xl border border-stone-200 max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl p-6 space-y-4"
          >
            <div className="flex justify-between items-center border-b border-stone-100 pb-3">
              <h3 className="text-sm font-semibold text-stone-900">Edit Student Profile</h3>
              <button onClick={() => setIsEditing(false)} className="p-1 hover:bg-stone-100 rounded-lg text-stone-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmitEdit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className={labelCls}>Full Name *</label>
                  <input type="text" required value={formName} onChange={e => setFormName(e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Grade / Class *</label>
                  <select value={formGrade} onChange={e => setFormGrade(e.target.value)} className={inputCls}>
                    {GRADE_OPTIONS.map(g => <option key={g}>{g}</option>)}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Status</label>
                  <select value={formStatus} onChange={e => setFormStatus(e.target.value as 'Active' | 'Inactive')} className={inputCls}>
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive / Withdrawn</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Student Email</label>
                  <input type="email" value={formEmail} onChange={e => setFormEmail(e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Student Phone</label>
                  <input type="text" value={formPhone} onChange={e => setFormPhone(e.target.value)} className={inputCls} />
                </div>
                <div className="col-span-2">
                  <label className={labelCls}>Parent / Guardian Name *</label>
                  <input type="text" required value={formParentName} onChange={e => setFormParentName(e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Parent Phone *</label>
                  <input type="text" required value={formParentPhone} onChange={e => setFormParentPhone(e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Parent Email</label>
                  <input type="email" value={formParentEmail} onChange={e => setFormParentEmail(e.target.value)} className={inputCls} />
                </div>
              </div>
              <div>
                <label className={labelCls}>Enrolled Batches</label>
                <div className="grid grid-cols-2 gap-1.5 p-2.5 bg-stone-50 rounded-lg border border-stone-100 max-h-[100px] overflow-y-auto">
                  {batches.map(b => (
                    <label key={b.id} className="flex items-center gap-1.5 cursor-pointer text-xs">
                      <input type="checkbox" checked={formEnrolledBatches.includes(b.id)} onChange={() => handleToggleFormBatch(b.id)} className="rounded text-indigo-600" />
                      <span className="text-stone-700">{b.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <label className={labelCls}>Notes</label>
                <textarea value={formNotes} onChange={e => setFormNotes(e.target.value)} rows={2} className={inputCls} />
              </div>
              <div className="flex justify-end gap-2 border-t border-stone-100 pt-3">
                <button type="button" onClick={() => setIsEditing(false)} className="px-4 py-2 text-xs border border-stone-200 text-stone-600 rounded-lg hover:bg-stone-50">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700">Save Changes</button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* Attendance Modal */}
      {isMarkingAttendance && attBatchId && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-xl border border-stone-200 max-w-md w-full max-h-[85vh] flex flex-col shadow-2xl p-6"
          >
            <div className="flex justify-between items-center border-b border-stone-100 pb-3 shrink-0">
              <div>
                <h3 className="text-sm font-semibold text-stone-900">Mark Attendance</h3>
                <p className="text-xs text-stone-500 mt-0.5">{batches.find(b => b.id === attBatchId)?.name}</p>
              </div>
              <button onClick={() => setIsMarkingAttendance(false)} className="p-1 hover:bg-stone-100 rounded-lg text-stone-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmitAttendance} className="flex-1 overflow-y-auto py-4 space-y-4">
              <div>
                <label className={labelCls}>Lesson Date</label>
                <input type="date" required value={attDate} onChange={e => setAttDate(e.target.value)} className={inputCls} />
              </div>
              <div className="space-y-2 border-t border-stone-100 pt-3">
                <h4 className="text-xs font-semibold text-stone-700">Student Roll</h4>
                <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                  {students.filter(s => s.enrolledBatches.includes(attBatchId) && s.status === 'Active').map(student => (
                    <div key={student.id} className="flex items-center justify-between p-2.5 bg-stone-50 rounded-lg border border-stone-100">
                      <div>
                        <span className="text-xs font-semibold text-stone-800 block">{student.name}</span>
                        <span className="text-[10px] text-stone-400">{student.gradeOrClass}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        {(['Present', 'Absent', 'Late', 'Excused'] as const).map(status => (
                          <button
                            key={status}
                            type="button"
                            onClick={() => setAttMap({ ...attMap, [student.id]: status })}
                            className={`px-1.5 py-1 text-[10px] font-semibold rounded cursor-pointer transition-colors ${
                              attMap[student.id] === status
                                ? status === 'Present' ? 'bg-green-600 text-white'
                                  : status === 'Absent' ? 'bg-rose-600 text-white'
                                  : status === 'Late' ? 'bg-amber-500 text-white'
                                  : 'bg-stone-600 text-white'
                                : 'bg-stone-100 hover:bg-stone-200 text-stone-500'
                            }`}
                          >
                            {status[0]}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                  {students.filter(s => s.enrolledBatches.includes(attBatchId) && s.status === 'Active').length === 0 && (
                    <p className="text-center py-6 text-xs text-stone-400 italic">No active students in this batch.</p>
                  )}
                </div>
              </div>
              <div className="flex justify-end gap-2 border-t border-stone-100 pt-3">
                <button type="button" onClick={() => setIsMarkingAttendance(false)} className="px-4 py-2 text-xs border border-stone-200 text-stone-600 rounded-lg">Cancel</button>
                <button
                  type="submit"
                  disabled={students.filter(s => s.enrolledBatches.includes(attBatchId) && s.status === 'Active').length === 0}
                  className="px-4 py-2 text-xs bg-stone-900 text-white font-semibold rounded-lg disabled:bg-stone-300 disabled:cursor-not-allowed"
                >
                  Save Roll
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
