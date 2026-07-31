/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  BookOpen,
  Plus,
  Edit2,
  Trash2,
  Clock,
  Coins,
  CheckCircle,
  FileText,
  Search,
  ChevronRight,
  GraduationCap
} from 'lucide-react';
import { Course, Student, Batch, CourseCreateInput } from '../types';
import { useTenant } from '../contexts/TenantContext';
import { useToast } from './Toast';
import { formatINR } from '../utils/format';

interface CoursesManagerProps {
  courses: Course[];
  students: Student[];
  batches: Batch[];
  onAddCourse: (course: CourseCreateInput) => void;
  onEditCourse: (course: Course) => void;
  onDeleteCourse: (id: string) => void;
}

export default function CoursesManager({
  courses,
  students,
  batches,
  onAddCourse,
  onEditCourse,
  onDeleteCourse
}: CoursesManagerProps) {
  const { showConfirm } = useToast();
  const { tenant } = useTenant();
  const [searchQuery, setSearchQuery] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [duration, setDuration] = useState('16 Weeks');
  const [fees, setFees] = useState(30000);
  const [description, setDescription] = useState('');
  const [syllabusInput, setSyllabusInput] = useState('');

  // Reset Form
  const resetForm = () => {
    setName('');
    setCode('');
    setDuration('16 Weeks');
    setFees(30000);
    setDescription('');
    setSyllabusInput('');
    setIsAdding(false);
    setEditingCourse(null);
  };

  const handleEditClick = (course: Course) => {
    setEditingCourse(course);
    setName(course.name);
    setCode(course.code);
    setDuration(course.duration);
    setFees(course.fees);
    setDescription(course.description);
    setSyllabusInput(course.syllabus ? course.syllabus.join('\n') : '');
    setIsAdding(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !code || !duration || !fees) return;

    const syllabus = syllabusInput
      ? syllabusInput.split('\n').map(s => s.trim()).filter(Boolean)
      : [];

    if (editingCourse) {
      onEditCourse({
        ...editingCourse,
        name,
        code,
        duration,
        fees: Number(fees),
        description,
        syllabus
      });
    } else {
      onAddCourse({
        name,
        code,
        duration,
        fees: Number(fees),
        description,
        syllabus
      });
    }
    resetForm();
  };

  const filteredCourses = courses.filter(c => 
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Helper stats
  const getEnrolledCount = (courseId: string) => {
    // Batches for this course
    const courseBatches = batches.filter(b => b.courseId === courseId).map(b => b.id);
    if (courseBatches.length === 0) return 0;
    // Students enrolled in these batches
    return students.filter(s => 
      s.status === 'Active' && 
      s.enrolledBatches.some(bid => courseBatches.includes(bid))
    ).length;
  };

  return (
    <div className="space-y-6">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-sm font-semibold text-stone-900">Course Catalog</h2>
          <p className="text-xs text-stone-500 mt-0.5">Manage curricula, pricing, and syllabi for {tenant.name} training cohorts.</p>
        </div>

        <button
          onClick={() => {
            resetForm();
            setIsAdding(true);
          }}
          className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 rounded-lg shadow-sm transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add New Course
        </button>
      </div>

      {/* Adding / Editing Modal form overlay */}
      {isAdding && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
        >
          <motion.div 
            initial={{ scale: 0.95, y: 15 }}
            animate={{ scale: 1, y: 0 }}
            className="bg-white rounded-xl shadow-xl border border-stone-200 max-w-lg w-full p-6 relative max-h-[90vh] overflow-y-auto"
          >
            <div className="flex justify-between items-center pb-4 border-b border-stone-100">
              <h2 className="text-sm font-semibold text-stone-900">
                {editingCourse ? 'Edit Course' : 'Add Course'}
              </h2>
              <button 
                onClick={resetForm}
                className="text-stone-400 hover:text-stone-600 text-xs font-semibold px-2 py-1 rounded hover:bg-stone-50"
              >
                Cancel
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1 col-span-2">
                  <label className="font-semibold text-stone-700 block">Course Name *</label>
                  <input 
                    type="text" 
                    required 
                    value={name} 
                    onChange={e => setName(e.target.value)}
                    placeholder="e.g. Full Stack Web Development (MERN Stack)"
                    className="w-full p-2.5 border border-stone-200 rounded-lg bg-stone-50 focus:bg-white focus:ring-1 focus:ring-indigo-500 transition-all outline-none" 
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-stone-700 block">Course Code *</label>
                  <input 
                    type="text" 
                    required 
                    value={code} 
                    onChange={e => setCode(e.target.value)}
                    placeholder="e.g. FSWD-MERN"
                    className="w-full p-2.5 border border-stone-200 rounded-lg bg-stone-50 focus:bg-white focus:ring-1 focus:ring-indigo-500 transition-all outline-none" 
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-stone-700 block">Duration *</label>
                  <input 
                    type="text" 
                    required 
                    value={duration} 
                    onChange={e => setDuration(e.target.value)}
                    placeholder="e.g. 24 Weeks (6 Months)"
                    className="w-full p-2.5 border border-stone-200 rounded-lg bg-stone-50 focus:bg-white focus:ring-1 focus:ring-indigo-500 transition-all outline-none" 
                  />
                </div>

                <div className="space-y-1 col-span-2">
                  <label className="font-semibold text-stone-700 block">Tuition Fees (₹ INR) *</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-stone-500">₹</span>
                    <input 
                      type="number" 
                      required 
                      value={fees} 
                      onChange={e => setFees(Number(e.target.value))}
                      placeholder="45000"
                      min={0}
                      className="w-full pl-7 pr-3 py-2.5 border border-stone-200 rounded-lg bg-stone-50 focus:bg-white focus:ring-1 focus:ring-indigo-500 transition-all outline-none" 
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-stone-700 block">Brief Description *</label>
                <textarea 
                  rows={3}
                  required
                  value={description} 
                  onChange={e => setDescription(e.target.value)}
                  placeholder="Provide an overview of what competencies, technologies, and stacks are taught in this course."
                  className="w-full p-2.5 border border-stone-200 rounded-lg bg-stone-50 focus:bg-white focus:ring-1 focus:ring-indigo-500 transition-all outline-none resize-none" 
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-stone-700 block">Syllabus Modules (One module per line)</label>
                <textarea 
                  rows={4}
                  value={syllabusInput} 
                  onChange={e => setSyllabusInput(e.target.value)}
                  placeholder="Module 1: HTML & CSS Fundamentals&#13;Module 2: JavaScript & DOM&#13;Module 3: React Single Page Apps"
                  className="w-full p-2.5 border border-stone-200 rounded-lg bg-stone-50 focus:bg-white focus:ring-1 focus:ring-indigo-500 font-mono text-[11px] transition-all outline-none resize-none" 
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button 
                  type="submit" 
                  className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg shadow-md transition-colors"
                >
                  Save Course
                </button>
                <button 
                  type="button" 
                  onClick={resetForm}
                  className="px-4 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-700 font-semibold rounded-lg transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}

      {/* Search Toolbar */}
      <div className="bg-white border border-stone-200 rounded-xl p-4 shadow-sm flex flex-col sm:flex-row justify-between items-center gap-3">
        <div className="relative w-full sm:max-w-xs">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input 
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search curricula & keywords..."
            className="w-full pl-9 pr-3.5 py-1.5 text-xs border border-stone-200 rounded-lg bg-stone-50 focus:bg-white focus:ring-1 focus:ring-indigo-500 transition-all outline-none"
          />
        </div>
        <div className="text-[11px] text-stone-400 font-mono">
          Catalog: {courses.length} Course{courses.length !== 1 ? 's' : ''} available
        </div>
      </div>

      {/* Course List Display Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {filteredCourses.length > 0 ? (
          filteredCourses.map((course) => {
            const enrolled = getEnrolledCount(course.id);
            const courseBatches = batches.filter(b => b.courseId === course.id);

            return (
              <motion.div
                key={course.id}
                layout
                className="bg-white border border-stone-200 rounded-xl shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between overflow-hidden"
              >
                {/* Upper Card Block */}
                <div className="p-5 space-y-4">
                  {/* Badge & Code */}
                  <div className="flex justify-between items-center">
                    <span className="px-2 py-0.5 font-mono text-[9px] font-bold tracking-wider bg-stone-100 text-stone-600 rounded">
                      {course.code}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleEditClick(course)}
                        title="Edit course details"
                        className="p-1.5 text-stone-400 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-colors"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => showConfirm('Delete this course?', () => onDeleteCourse(course.id), {
                          description: 'All linked batches will become unlinked. This cannot be undone.',
                          confirmLabel: 'Delete Course',
                        })}
                        title="Delete course"
                        className="p-1.5 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Course Title */}
                  <div>
                    <h3 className="font-semibold text-stone-800 text-[14px] leading-snug hover:text-indigo-600 transition-colors">
                      {course.name}
                    </h3>
                    <p className="text-[11px] text-stone-500 mt-1.5 line-clamp-2">
                      {course.description}
                    </p>
                  </div>

                  {/* Metadata Stats */}
                  <div className="grid grid-cols-2 gap-2 pt-2 text-[11px] border-t border-stone-100">
                    <div className="flex items-center gap-1.5 text-stone-600">
                      <Clock className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                      <span>{course.duration}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-stone-600">
                      <Coins className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span className="font-bold text-stone-800">{formatINR(course.fees)}</span>
                    </div>
                  </div>

                  {/* Connected Batches summary */}
                  <div className="space-y-1 text-[11px]">
                    <span className="text-stone-400 font-semibold uppercase tracking-wider text-[9px] block">Active Batches</span>
                    {courseBatches.length > 0 ? (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {courseBatches.map(b => (
                          <span key={b.id} className="px-1.5 py-0.5 bg-stone-50 border border-stone-150 text-stone-600 rounded text-[9px]">
                            {b.name}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-stone-400 italic text-[10px] block mt-0.5">No active batches for this course.</span>
                    )}
                  </div>
                </div>

                {/* Bottom Syllabus & Enrollment Panel */}
                <div className="bg-stone-50 border-t border-stone-200 p-4 space-y-3">
                  {/* Active Students count */}
                  <div className="flex justify-between items-center text-[11px]">
                    <span className="text-stone-500 font-medium">Active Enrolled Students:</span>
                    <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-bold font-mono text-[10px]">
                      {enrolled}
                    </span>
                  </div>

                  {/* Syllabus Modules mini-preview */}
                  {course.syllabus && course.syllabus.length > 0 && (
                    <div className="space-y-1">
                      <span className="text-[9px] font-bold text-stone-400 uppercase tracking-widest block">Curriculum Preview</span>
                      <ul className="space-y-1 mt-1 text-[10px] text-stone-600">
                        {course.syllabus.slice(0, 3).map((module, idx) => (
                          <li key={idx} className="flex items-start gap-1 line-clamp-1">
                            <CheckCircle className="w-3 h-3 text-indigo-500 shrink-0 mt-0.5" />
                            <span className="truncate">{module}</span>
                          </li>
                        ))}
                        {course.syllabus.length > 3 && (
                          <li className="text-[9px] text-stone-400 font-mono italic pl-4">
                            + {course.syllabus.length - 3} more modules
                          </li>
                        )}
                      </ul>
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })
        ) : (
          <div className="col-span-full py-12 text-center text-stone-500 bg-white border border-stone-200 rounded-xl">
            <GraduationCap className="w-12 h-12 text-stone-300 mx-auto mb-3" />
            <p className="text-sm font-medium text-stone-600">No courses found</p>
            <p className="text-xs text-stone-400 mt-1">Add a new course using the "Add New Course" button above.</p>
          </div>
        )}
      </div>
    </div>
  );
}
