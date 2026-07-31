/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  BookOpen,
  Clock,
  Calendar,
  User,
  Plus,
  Users,
  X,
  Trash2,
  Bookmark
} from 'lucide-react';
import { Batch, Student, Course, BatchCreateInput } from '../types';
import { useToast } from './Toast';

interface BatchesSchedulerProps {
  batches: Batch[];
  students: Student[];
  courses: Course[];
  onAddBatch: (batch: BatchCreateInput) => void;
  onDeleteBatch: (id: string) => void;
}

export default function BatchesScheduler({
  batches,
  students,
  courses,
  onAddBatch,
  onDeleteBatch
}: BatchesSchedulerProps) {
  const { showToast, showConfirm } = useToast();
  const [isAddingBatch, setIsAddingBatch] = useState(false);

  // Form Fields
  const [formName, setFormName] = useState('');
  const [formSubject, setFormSubject] = useState('Web Development');
  const [formCourseId, setFormCourseId] = useState(courses[0]?.id || '');
  const [formTutor, setFormTutor] = useState('');
  const [formTimings, setFormTimings] = useState('06:00 PM - 07:30 PM');
  const [formCapacity, setFormCapacity] = useState(25);
  const [formDays, setFormDays] = useState<string[]>([]);

  const DAYS_OF_WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  // Helper to get students enrolled in a specific batch
  const getEnrolledStudents = (batchId: string) => {
    return students.filter(s => s.enrolledBatches.includes(batchId) && s.status === 'Active');
  };

  const handleToggleFormDay = (day: string) => {
    if (formDays.includes(day)) {
      setFormDays(formDays.filter(d => d !== day));
    } else {
      setFormDays([...formDays, day]);
    }
  };

  const handleSubmitAddBatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName || !formTutor || formDays.length === 0) {
      showToast('Batch Name, Tutor Name, and at least one schedule day are required.', 'error');
      return;
    }
    onAddBatch({
      name: formName,
      subject: formSubject,
      tutor: formTutor,
      timings: formTimings,
      maxCapacity: Number(formCapacity),
      daysOfWeek: formDays,
      courseId: formCourseId || undefined
    });
    setIsAddingBatch(false);
    
    // Reset
    setFormName('');
    setFormTutor('');
    setFormTimings('06:00 PM - 07:30 PM');
    setFormCapacity(25);
    setFormDays([]);
    setFormCourseId(courses[0]?.id || '');
  };

  return (
    <div className="space-y-6">
      {/* Header action bar */}
      <div className="bg-white border border-stone-200 rounded-xl p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-stone-900">Batches & Schedule</h2>
          <p className="text-xs text-stone-500 mt-0.5">Manage tutoring schedules, subject divisions, instructor allocations, and lesson planning.</p>
        </div>
        <button
          onClick={() => setIsAddingBatch(true)}
          id="btn-add-batch-slot"
          className="flex items-center gap-1 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Batch Slot
        </button>
      </div>

      {/* Grid: Schedule Calendar vs List of classes */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left 2 Columns: Weekly Schedule Matrix */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-stone-900 mb-4 flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-stone-400" />
              Weekly Class Matrix
            </h3>

            {/* Matrix layout with days of week as columns */}
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
              {DAYS_OF_WEEK.map(day => {
                // Filter classes that run on this day
                const dayBatches = batches.filter(b => b.daysOfWeek.includes(day));

                return (
                  <div key={day} className="bg-stone-50 rounded-lg p-2.5 border border-stone-100 min-h-[220px] flex flex-col space-y-2">
                    <div className="border-b border-stone-200 pb-1.5 text-center">
                      <span className="text-[10px] uppercase font-bold text-stone-400 tracking-wider block">{day}</span>
                      <span className="text-[9px] text-stone-400 font-semibold">{dayBatches.length} scheduled</span>
                    </div>

                    <div className="flex-1 space-y-2">
                      {dayBatches.map(b => {
                        const enrolled = getEnrolledStudents(b.id);
                        return (
                          <div 
                            key={`${day}-${b.id}`} 
                            className="p-2 bg-white rounded border border-stone-200 shadow-sm space-y-1 hover:border-indigo-300 transition-colors"
                          >
                            <span className="text-[8px] font-bold text-indigo-700 bg-indigo-50 px-1 rounded uppercase">
                              {b.subject}
                            </span>
                            <h5 className="text-[10px] font-bold text-stone-800 leading-tight line-clamp-2">{b.name}</h5>
                            <p className="text-[8px] text-stone-500 font-medium leading-none flex items-center gap-0.5">
                              <Clock className="w-2.5 h-2.5" />
                              {b.timings.split(' ')[0]} {b.timings.split(' ')[1]}
                            </p>
                            <p className="text-[8px] text-stone-400 truncate flex items-center gap-0.5">
                              <User className="w-2.5 h-2.5" />
                              {b.tutor.split(' ')[1] || b.tutor}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Class lists & allocations */}
        <div className="space-y-4">
          <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm space-y-4">
            <h3 className="text-sm font-semibold text-stone-900 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-stone-400" />
              Batch Roster
            </h3>

            <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
              {batches.map(b => {
                const enrolled = getEnrolledStudents(b.id);
                const pct = Math.round((enrolled.length / b.maxCapacity) * 100);
                const linkedCourse = courses.find(c => c.id === b.courseId);

                return (
                  <div key={b.id} className="p-3.5 bg-stone-50 border border-stone-100 rounded-lg space-y-2.5">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[8px] font-bold text-indigo-700 bg-indigo-50 px-1 rounded uppercase">
                          {b.subject}
                        </span>
                        <h4 className="text-xs font-bold text-stone-850 mt-1">{b.name}</h4>
                        {linkedCourse && (
                          <div className="text-[10px] text-indigo-600 font-semibold flex items-center gap-1 mt-0.5">
                            <Bookmark className="w-3 h-3 text-indigo-500 shrink-0" />
                            <span className="truncate max-w-[150px]">{linkedCourse.name}</span>
                          </div>
                        )}
                        <p className="text-[10px] text-stone-500 font-medium flex items-center gap-1 mt-0.5">
                          <User className="w-3.5 h-3.5 text-stone-400" />
                          Tutor: {b.tutor}
                        </p>
                      </div>
                      
                      <button
                        onClick={() => showConfirm('Delete this batch?', () => onDeleteBatch(b.id), {
                          description: 'Students in this batch will lose their batch assignment.',
                          confirmLabel: 'Delete Batch',
                        })}
                        className="p-1 hover:bg-rose-50 text-stone-400 hover:text-rose-600 rounded cursor-pointer"
                        title="Delete Batch"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Capacity Gauge */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px] font-semibold text-stone-500">
                        <span>{enrolled.length} / {b.maxCapacity} students</span>
                        <span>{pct}% Filled</span>
                      </div>
                      <div className="w-full h-1.5 bg-stone-200 rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full ${
                            pct >= 90 ? 'bg-rose-500' : pct >= 65 ? 'bg-amber-500' : 'bg-green-600'
                          }`}
                          style={{ width: `${Math.min(pct, 100)}%` }}
                        ></div>
                      </div>
                    </div>

                    {/* Enrolled Names mini-list */}
                    {enrolled.length > 0 && (
                      <div className="pt-2 border-t border-stone-200/50">
                        <span className="text-[9px] font-bold text-stone-400 block uppercase tracking-wider mb-1">Enrolled:</span>
                        <div className="flex flex-wrap gap-1">
                          {enrolled.map(st => (
                            <span key={st.id} className="text-[9px] bg-white text-stone-600 border border-stone-250 px-1.5 py-0.5 rounded font-medium">
                              {st.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

      </div>

      {/* Add Batch Modal */}
      {isAddingBatch && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-xl border border-stone-200 max-w-sm w-full p-6 space-y-4"
          >
            <div className="flex justify-between items-center border-b border-stone-100 pb-3">
              <h3 className="text-sm font-semibold text-stone-900">Add Batch</h3>
              <button onClick={() => setIsAddingBatch(false)} className="p-1 hover:bg-stone-100 rounded text-stone-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitAddBatch} className="space-y-3.5 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-stone-700 block">Batch Name *</label>
                <input 
                  type="text" 
                  required 
                  value={formName} 
                  onChange={e => setFormName(e.target.value)}
                  placeholder="e.g. Geometry Honors (Grade 10)"
                  className="w-full p-2 border border-stone-200 rounded-md focus:ring-1 focus:ring-indigo-500" 
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-stone-700 block">Linked Course Curriculum *</label>
                <select 
                  value={formCourseId} 
                  required
                  onChange={e => {
                    const cid = e.target.value;
                    setFormCourseId(cid);
                    const selected = courses.find(c => c.id === cid);
                    if (selected) {
                      setFormSubject(selected.name.includes('MERN') ? 'Web Development' : selected.name.includes('Python') ? 'Data Science' : 'DevOps');
                    }
                  }}
                  className="w-full p-2 border border-stone-200 rounded-md focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="">-- Select Course Program --</option>
                  {courses.map(c => (
                    <option key={c.id} value={c.id}>{c.name} ({c.code})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-stone-700 block">Subject Category</label>
                  <input 
                    type="text" 
                    required 
                    value={formSubject} 
                    onChange={e => setFormSubject(e.target.value)}
                    placeholder="e.g. Web Development"
                    className="w-full p-2 border border-stone-200 rounded-md" 
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-stone-700 block">Max Seats Capacity</label>
                  <input 
                    type="number" 
                    required 
                    min={5}
                    max={50}
                    value={formCapacity} 
                    onChange={e => setFormCapacity(Number(e.target.value))}
                    className="w-full p-2 border border-stone-200 rounded-md" 
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-stone-700 block">Tutor Name *</label>
                <input 
                  type="text" 
                  required 
                  value={formTutor} 
                  onChange={e => setFormTutor(e.target.value)}
                  placeholder="e.g. Prof. Alan Turing"
                  className="w-full p-2 border border-stone-200 rounded-md" 
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-stone-700 block">Timings Slot *</label>
                <input 
                  type="text" 
                  required 
                  value={formTimings} 
                  onChange={e => setFormTimings(e.target.value)}
                  placeholder="e.g. 04:00 PM - 05:30 PM"
                  className="w-full p-2 border border-stone-200 rounded-md" 
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-stone-700 block">Days of the Week *</label>
                <div className="flex gap-1.5">
                  {DAYS_OF_WEEK.map(d => {
                    const active = formDays.includes(d);
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => handleToggleFormDay(d)}
                        className={`flex-1 py-1.5 font-bold rounded text-[10px] uppercase border cursor-pointer ${
                          active 
                            ? 'bg-stone-900 text-white border-stone-950' 
                            : 'bg-stone-50 text-stone-500 border-stone-200 hover:bg-stone-100'
                        }`}
                      >
                        {d}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-stone-100 pt-3">
                <button 
                  type="button" 
                  onClick={() => setIsAddingBatch(false)} 
                  className="px-4 py-2 border border-stone-200 text-stone-600 rounded-md"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="px-4 py-2 bg-indigo-600 text-white font-semibold rounded-md"
                >
                  Save Batch Slot
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
