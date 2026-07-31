/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Demo fixture data — Phase 0: fully tenant-aware.
 *
 * All records now carry tenantId, branchId (where applicable), and
 * ISO 8601 createdAt / updatedAt timestamps.
 *
 * billingPeriod is stored as "YYYY-MM" (e.g. "2026-07"), not "July 2026".
 * Use formatBillingPeriod() from utils/billing.ts for display.
 *
 * Storage strategy (Phase 0):
 *   Keys are still the original unscoped strings ("crm_students" etc.).
 *   Phase 1 will scope keys per tenant: "crm:${tenantId}:students".
 *   A migration helper in getOrInitStorage checks the old key first so
 *   existing demo data is preserved transparently.
 *
 * TODO Phase 1: Add tenantId parameter to storage key scoping.
 */

import { Student, Lead, Batch, AttendanceRecord, Invoice, ActivityLog, Course } from '../types';
import { DEMO_TENANT_ID, DEMO_BRANCH_ID, DEMO_USER_ID } from '../config/demoTenant';

// ─── Courses ──────────────────────────────────────────────────────────────────
export const INITIAL_COURSES: Course[] = [
  {
    id: 'course-1',
    tenantId: DEMO_TENANT_ID,
    name: 'Full Stack Web Development (MERN Stack)',
    code: 'FSWD-MERN',
    duration: '24 Weeks',
    fees: 45000,
    description: 'Comprehensive end-to-end training covering MongoDB, Express.js, React, and Node.js. Includes responsive layout with Tailwind CSS, REST API architectures, token-based authentication, git/GitHub workflows, and cloud deployment pipelines.',
    syllabus: [
      'HTML5, CSS3, Tailwind CSS & Responsive Layouts',
      'Modern JavaScript (ES6+), DOM, Async/Await and JSON APIs',
      'React.js Components, State, Hooks, and Client Routing',
      'Backend Servers using Node.js & Express.js with REST guidelines',
      'NoSQL Database Design, Schema Modeling with MongoDB & Mongoose',
      'Deploying Production Apps (AWS, Render, Vercel) & Git Collaboration',
    ],
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  },
  {
    id: 'course-2',
    tenantId: DEMO_TENANT_ID,
    name: 'Python Programming & Data Science with Generative AI',
    code: 'PY-DS-AI',
    duration: '16 Weeks',
    fees: 35000,
    description: 'Master Python fundamentals and transition into data analysis and intelligence systems. Covers data manipulation, mathematical scripting, machine learning engines, and Generative AI prompt engineering.',
    syllabus: [
      'Python Language Essentials & Object-Oriented Paradigms',
      'Structured Query Language (SQL) & Database Relations',
      'Numerical Computation & Analytics using NumPy, Pandas & Jupyter',
      'Data Visualization & Plotting (Matplotlib, Seaborn, Plotly)',
      'Machine Learning Models & Integration of Google Gemini/OpenAI GenAI Models',
    ],
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  },
  {
    id: 'course-3',
    tenantId: DEMO_TENANT_ID,
    name: 'Cloud Computing & AWS DevOps Professional',
    code: 'DEVOPS-AWS',
    duration: '12 Weeks',
    fees: 30000,
    description: 'Build robust cloud infrastructure and automated software delivery systems. Gain high-demand expertise in AWS virtualization, Docker/Kubernetes container systems, Jenkins integration, and Terraform scripting.',
    syllabus: [
      'AWS Cloud Computing Core (EC2, S3, RDS, IAM, VPC)',
      'Linux Operating Systems, Bash Shell Scripting & Command Utilities',
      'Docker Containers & Kubernetes Multi-container Orchestration',
      'Continuous Integration / Continuous Deployment (CI/CD) pipelines',
      'Infrastructure as Code (IaC) using Terraform & Config Management',
    ],
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  },
];

// ─── Batches ──────────────────────────────────────────────────────────────────
export const INITIAL_BATCHES: Batch[] = [
  {
    id: 'batch-1',
    tenantId: DEMO_TENANT_ID,
    branchId: DEMO_BRANCH_ID,
    courseId: 'course-1',
    name: 'MERN Full Stack - Evening Cohort A',
    subject: 'Web Development',
    tutor: 'Amit Sharma',
    timings: '06:00 PM - 07:30 PM',
    maxCapacity: 25,
    currentEnrollment: 3,
    daysOfWeek: ['Mon', 'Wed', 'Fri'],
    status: 'active',
    createdAt: '2026-01-15T00:00:00Z',
    updatedAt: '2026-07-01T00:00:00Z',
  },
  {
    id: 'batch-2',
    tenantId: DEMO_TENANT_ID,
    branchId: DEMO_BRANCH_ID,
    courseId: 'course-2',
    name: 'Python & ML Essentials - Morning Cohort B',
    subject: 'Data Science',
    tutor: 'Priya Patel',
    timings: '09:00 AM - 10:30 AM',
    maxCapacity: 20,
    currentEnrollment: 2,
    daysOfWeek: ['Tue', 'Thu'],
    status: 'active',
    createdAt: '2026-02-01T00:00:00Z',
    updatedAt: '2026-07-01T00:00:00Z',
  },
  {
    id: 'batch-3',
    tenantId: DEMO_TENANT_ID,
    branchId: DEMO_BRANCH_ID,
    courseId: 'course-3',
    name: 'AWS Cloud & DevOps - Weekend Intensive',
    subject: 'DevOps',
    tutor: 'Rajesh Kumar',
    timings: '02:00 PM - 05:00 PM',
    maxCapacity: 15,
    currentEnrollment: 1,
    daysOfWeek: ['Sat'],
    status: 'active',
    createdAt: '2026-03-01T00:00:00Z',
    updatedAt: '2026-07-01T00:00:00Z',
  },
  {
    id: 'batch-4',
    tenantId: DEMO_TENANT_ID,
    branchId: DEMO_BRANCH_ID,
    courseId: 'course-1',
    name: 'React.js Frontend Specialized Workshop',
    subject: 'Web Development',
    tutor: 'Amit Sharma',
    timings: '04:00 PM - 05:30 PM',
    maxCapacity: 25,
    currentEnrollment: 2,
    daysOfWeek: ['Tue', 'Thu'],
    status: 'active',
    createdAt: '2026-04-01T00:00:00Z',
    updatedAt: '2026-07-01T00:00:00Z',
  },
];

// ─── Students ─────────────────────────────────────────────────────────────────
export const INITIAL_STUDENTS: Student[] = [
  {
    id: 'stu-1',
    tenantId: DEMO_TENANT_ID,
    branchId: DEMO_BRANCH_ID,
    name: 'Alex Rivera',
    email: 'alex.rivera@student.com',
    phone: '+91 99887 76655',
    parentName: 'Sophia Rivera',
    parentPhone: '+91 99887 76650',
    parentEmail: 'sophia.rivera@parent.com',
    enrolledBatches: ['batch-1', 'batch-2'],
    status: 'Active',
    joinDate: '2026-02-15',
    gradeOrClass: 'Graduate',
    notes: 'Very focused on frontend. Excellent responsive design projects. Struggled with backend Node.js routing but is improving.',
    createdAt: '2026-02-15T09:00:00Z',
    updatedAt: '2026-07-01T00:00:00Z',
  },
  {
    id: 'stu-2',
    tenantId: DEMO_TENANT_ID,
    branchId: DEMO_BRANCH_ID,
    name: 'Chloe Chen',
    email: 'chloe.chen@student.com',
    phone: '+91 91234 56789',
    parentName: 'David Chen',
    parentPhone: '+91 91234 56780',
    parentEmail: 'david.chen@parent.com',
    enrolledBatches: ['batch-1', 'batch-3'],
    status: 'Active',
    joinDate: '2026-01-10',
    gradeOrClass: 'Final Year Student',
    notes: 'Incredible speed in assignments. Showing great potential in backend database connections.',
    createdAt: '2026-01-10T09:00:00Z',
    updatedAt: '2026-07-01T00:00:00Z',
  },
  {
    id: 'stu-3',
    tenantId: DEMO_TENANT_ID,
    branchId: DEMO_BRANCH_ID,
    name: 'Ethan Hunt',
    email: 'ethan.hunt@student.com',
    phone: '+91 88776 65544',
    parentName: 'Julia Hunt',
    parentPhone: '+91 88776 65541',
    parentEmail: 'julia.hunt@parent.com',
    enrolledBatches: ['batch-2'],
    status: 'Active',
    joinDate: '2026-03-01',
    gradeOrClass: 'Working Professional',
    notes: 'Analytical and quick. Easily relates Pandas transformations to SQL relations.',
    createdAt: '2026-03-01T09:00:00Z',
    updatedAt: '2026-07-01T00:00:00Z',
  },
  {
    id: 'stu-4',
    tenantId: DEMO_TENANT_ID,
    branchId: DEMO_BRANCH_ID,
    name: 'Mia Thompson',
    email: 'mia.t@student.com',
    phone: '+91 77665 54433',
    parentName: 'Richard Thompson',
    parentPhone: '+91 77665 54430',
    parentEmail: 'richard.thompson@parent.com',
    enrolledBatches: ['batch-4'],
    status: 'Active',
    joinDate: '2026-04-12',
    gradeOrClass: 'Graduate',
    notes: 'Has made exceptional progress in building responsive UI mockups using TailwindCSS.',
    createdAt: '2026-04-12T09:00:00Z',
    updatedAt: '2026-07-01T00:00:00Z',
  },
  {
    id: 'stu-5',
    tenantId: DEMO_TENANT_ID,
    branchId: DEMO_BRANCH_ID,
    name: 'Ryan Davies',
    email: 'ryan.davies@student.com',
    phone: '+91 66554 43322',
    parentName: 'Helen Davies',
    parentPhone: '+91 66554 43320',
    parentEmail: 'helen.davies@parent.com',
    enrolledBatches: ['batch-1', 'batch-4'],
    status: 'Inactive',
    joinDate: '2025-09-05',
    gradeOrClass: 'Graduate',
    notes: 'Temporarily withdrew to prepare for college final exams. Intends to re-enroll next month.',
    createdAt: '2025-09-05T09:00:00Z',
    updatedAt: '2026-07-01T00:00:00Z',
  },
];

// ─── Leads ────────────────────────────────────────────────────────────────────
export const INITIAL_LEADS: Lead[] = [
  {
    id: 'lead-1',
    tenantId: DEMO_TENANT_ID,
    branchId: DEMO_BRANCH_ID,
    name: 'Isabella Taylor',
    email: 'isabella.t@gmail.com',
    phone: '+91 95554 32101',
    courseOfInterest: 'Full Stack Web Development (MERN Stack)',
    gradeOrClass: 'Graduate',
    status: 'New',
    inquiryDate: '2026-07-14',
    rawInquiryText: 'Hi, I recently graduated with a B.Tech in CSE. I am looking for a structured, hands-on training program in MERN stack development to build actual industry projects. Do you offer placement support or mock interviews?',
    followUpNotes: ['Web lead captured. Wants to build portfolio projects. Needs placement prep schedule.'],
    createdAt: '2026-07-14T10:00:00Z',
    updatedAt: '2026-07-14T10:00:00Z',
  },
  {
    id: 'lead-2',
    tenantId: DEMO_TENANT_ID,
    branchId: DEMO_BRANCH_ID,
    name: 'Oliver Martinez',
    email: 'martinez.family@outlook.com',
    phone: '+91 85553 21098',
    courseOfInterest: 'Cloud Computing & AWS DevOps Professional',
    gradeOrClass: 'Working Professional',
    status: 'Contacted',
    inquiryDate: '2026-07-12',
    rawInquiryText: 'Working as a system administrator, looking to upgrade my skills to DevOps and Cloud. I want details of the batch with Rajesh Kumar and information on weekend schedules.',
    followUpNotes: [
      'Called parent on July 13th. Described career goals. Shared brochure for DevOps. Very positive response.',
      'Asked about installment options for the ₹30,000 course fees.',
    ],
    nextFollowUpDate: '2026-07-18',
    createdAt: '2026-07-12T11:00:00Z',
    updatedAt: '2026-07-13T14:00:00Z',
  },
  {
    id: 'lead-3',
    tenantId: DEMO_TENANT_ID,
    branchId: DEMO_BRANCH_ID,
    name: 'Sophia Patel',
    email: 'patel.sophia@gmail.com',
    phone: '+91 75552 10987',
    courseOfInterest: 'Python Programming & Data Science with Generative AI',
    gradeOrClass: 'Final Year Student',
    status: 'Demo Scheduled',
    inquiryDate: '2026-07-08',
    rawInquiryText: 'I want to enroll in the Python and AI course. I need to implement a machine learning prototype for my university project.',
    followUpNotes: [
      'Emailed python syllabus and machine learning modules.',
      'Confirmed attendance for Saturday Trial Session with Priya Patel.',
    ],
    nextFollowUpDate: '2026-07-19',
    createdAt: '2026-07-08T09:00:00Z',
    updatedAt: '2026-07-10T16:00:00Z',
  },
  {
    id: 'lead-4',
    tenantId: DEMO_TENANT_ID,
    branchId: DEMO_BRANCH_ID,
    name: 'Marcus Brody',
    email: 'brody.m@yahoo.com',
    phone: '+91 65551 09876',
    courseOfInterest: 'Full Stack Web Development (MERN Stack)',
    gradeOrClass: 'Graduate',
    status: 'Enrolled',
    inquiryDate: '2026-06-20',
    rawInquiryText: 'Wants to improve full-stack programming competencies. Ready to start immediately.',
    followUpNotes: [
      'In Person inquiry.',
      'Attended demo class. Completed enrolment forms and paid ₹45,000 on June 30.',
    ],
    createdAt: '2026-06-20T10:00:00Z',
    updatedAt: '2026-06-30T15:00:00Z',
  },
  {
    id: 'lead-5',
    tenantId: DEMO_TENANT_ID,
    branchId: DEMO_BRANCH_ID,
    name: 'Lucas Anderson',
    email: 'lucas.anderson@yahoo.com',
    phone: '+91 55540 98765',
    courseOfInterest: 'Full Stack Web Development (MERN Stack)',
    gradeOrClass: 'Working Professional',
    status: 'Closed/Lost',
    inquiryDate: '2026-06-15',
    rawInquiryText: 'Looking for a daily morning class before 8 AM. But our batches are scheduled for post-office hours (evening / weekend).',
    followUpNotes: [
      'Suggested the AWS evening cohort.',
      'Parent said schedule conflicts with shift timings. Closed lead.',
    ],
    createdAt: '2026-06-15T09:00:00Z',
    updatedAt: '2026-06-22T10:00:00Z',
  },
];

// ─── Invoices ─────────────────────────────────────────────────────────────────
// billingPeriod is now stored as "YYYY-MM", not "July 2026".
export const INITIAL_INVOICES: Invoice[] = [
  {
    id: 'inv-101',
    tenantId: DEMO_TENANT_ID,
    branchId: DEMO_BRANCH_ID,
    studentId: 'stu-1',
    studentName: 'Alex Rivera',
    amount: 45000,
    dueDate: '2026-07-05',
    status: 'Paid',
    paidAmount: 45000,
    paymentDate: '2026-07-04',
    billingPeriod: '2026-07',
    items: [{ description: 'Full Stack Web Development (MERN Stack) - Batch Admission Fee', amount: 45000 }],
    createdAt: '2026-07-01T00:00:00Z',
    updatedAt: '2026-07-04T14:00:00Z',
  },
  {
    id: 'inv-102',
    tenantId: DEMO_TENANT_ID,
    branchId: DEMO_BRANCH_ID,
    studentId: 'stu-2',
    studentName: 'Chloe Chen',
    amount: 45000,
    dueDate: '2026-07-05',
    status: 'Paid',
    paidAmount: 45000,
    paymentDate: '2026-07-03',
    billingPeriod: '2026-07',
    items: [{ description: 'Full Stack Web Development (MERN Stack) - Course Fee (Paid in Full)', amount: 45000 }],
    createdAt: '2026-07-01T00:00:00Z',
    updatedAt: '2026-07-03T11:00:00Z',
  },
  {
    id: 'inv-103',
    tenantId: DEMO_TENANT_ID,
    branchId: DEMO_BRANCH_ID,
    studentId: 'stu-3',
    studentName: 'Ethan Hunt',
    amount: 35000,
    dueDate: '2026-07-05',
    status: 'Partial',
    paidAmount: 15000,
    paymentDate: '2026-07-06',
    billingPeriod: '2026-07',
    items: [{ description: 'Python Programming & Data Science with AI - Admission Token', amount: 35000 }],
    createdAt: '2026-07-01T00:00:00Z',
    updatedAt: '2026-07-06T10:00:00Z',
  },
  {
    id: 'inv-104',
    tenantId: DEMO_TENANT_ID,
    branchId: DEMO_BRANCH_ID,
    studentId: 'stu-4',
    studentName: 'Mia Thompson',
    amount: 45000,
    dueDate: '2026-07-05',
    status: 'Unpaid',
    paidAmount: 0,
    billingPeriod: '2026-07',
    items: [{ description: 'Full Stack Web Development (MERN Stack) - Pending Invoice', amount: 45000 }],
    createdAt: '2026-07-01T00:00:00Z',
    updatedAt: '2026-07-01T00:00:00Z',
  },
];

// ─── Attendance ───────────────────────────────────────────────────────────────
export const INITIAL_ATTENDANCE: AttendanceRecord[] = [
  {
    id: 'att-1',
    tenantId: DEMO_TENANT_ID,
    branchId: DEMO_BRANCH_ID,
    date: '2026-07-13',
    batchId: 'batch-1',
    attendanceMap: { 'stu-1': 'Present', 'stu-2': 'Present' },
    createdAt: '2026-07-13T18:00:00Z',
    updatedAt: '2026-07-13T18:00:00Z',
  },
  {
    id: 'att-2',
    tenantId: DEMO_TENANT_ID,
    branchId: DEMO_BRANCH_ID,
    date: '2026-07-14',
    batchId: 'batch-2',
    attendanceMap: { 'stu-1': 'Present', 'stu-3': 'Absent' },
    createdAt: '2026-07-14T11:00:00Z',
    updatedAt: '2026-07-14T11:00:00Z',
  },
  {
    id: 'att-3',
    tenantId: DEMO_TENANT_ID,
    branchId: DEMO_BRANCH_ID,
    date: '2026-07-15',
    batchId: 'batch-1',
    attendanceMap: { 'stu-1': 'Present', 'stu-2': 'Late' },
    createdAt: '2026-07-15T18:00:00Z',
    updatedAt: '2026-07-15T18:00:00Z',
  },
];

// ─── Activity logs ────────────────────────────────────────────────────────────
export const INITIAL_ACTIVITIES: ActivityLog[] = [
  {
    id: 'act-1',
    tenantId: DEMO_TENANT_ID,
    actorUserId: DEMO_USER_ID,
    type: 'student',
    message: 'New student enrollment: Alex Rivera joined MERN Full Stack cohort',
    timestamp: '2026-07-15T14:30:00Z',
    actor: 'Admin Owner',
    createdAt: '2026-07-15T14:30:00Z',
    updatedAt: '2026-07-15T14:30:00Z',
  },
  {
    id: 'act-2',
    tenantId: DEMO_TENANT_ID,
    actorUserId: DEMO_USER_ID,
    type: 'fee',
    message: 'Invoice inv-101 of ₹45,000 paid in full by Alex Rivera',
    timestamp: '2026-07-15T11:15:00Z',
    actor: 'Admin Owner',
    createdAt: '2026-07-15T11:15:00Z',
    updatedAt: '2026-07-15T11:15:00Z',
  },
  {
    id: 'act-3',
    tenantId: DEMO_TENANT_ID,
    actorUserId: DEMO_USER_ID,
    type: 'lead',
    message: 'New inquiry: Isabella Taylor interested in Full Stack Web Development',
    timestamp: '2026-07-14T09:45:00Z',
    actor: 'Admin Owner',
    createdAt: '2026-07-14T09:45:00Z',
    updatedAt: '2026-07-14T09:45:00Z',
  },
  {
    id: 'act-4',
    tenantId: DEMO_TENANT_ID,
    actorUserId: DEMO_USER_ID,
    type: 'attendance',
    message: 'Attendance marked for MERN Full Stack - Evening Cohort A on July 13',
    timestamp: '2026-07-13T18:00:00Z',
    actor: 'Admin Owner',
    createdAt: '2026-07-13T18:00:00Z',
    updatedAt: '2026-07-13T18:00:00Z',
  },
  {
    id: 'act-5',
    tenantId: DEMO_TENANT_ID,
    actorUserId: DEMO_USER_ID,
    type: 'ai',
    message: 'AI parent update drafted for Mia Thompson',
    timestamp: '2026-07-12T16:20:00Z',
    actor: 'Admin Owner',
    createdAt: '2026-07-12T16:20:00Z',
    updatedAt: '2026-07-12T16:20:00Z',
  },
];

// ─── Storage utilities ────────────────────────────────────────────────────────
/**
 * Reads from localStorage by key, falling back to initialData on miss or error.
 *
 * TODO Phase 1: Add tenantId parameter and scope keys as:
 *   `crm:${tenantId}:${key}`
 * This enables strict localStorage isolation per tenant when running multiple
 * institute demos in the same browser session.
 */
export function getOrInitStorage<T>(key: string, initialData: T): T {
  const stored = localStorage.getItem(key);
  if (stored) {
    try {
      return JSON.parse(stored) as T;
    } catch {
      // Corrupt data — fall through to initialise with defaults.
    }
  }
  localStorage.setItem(key, JSON.stringify(initialData));
  return initialData;
}

/**
 * Persists data to localStorage under the given key.
 *
 * TODO Phase 1: Accept tenantId and scope the key per tenant.
 */
export function saveToStorage<T>(key: string, data: T): void {
  localStorage.setItem(key, JSON.stringify(data));
}
