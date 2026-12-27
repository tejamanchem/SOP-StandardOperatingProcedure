import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { Organization } from '../models/Organization.js';
import { Store } from '../models/Store.js';
import { Department } from '../models/Department.js';
import { User } from '../models/User.js';
import { SOPDefinition } from '../models/SOPDefinition.js';
import { SOPInstance } from '../models/SOPInstance.js';
import { AuditLog } from '../models/AuditLog.js';

async function seed() {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/avani_sop_db';
  console.log(`[Seed] Connecting to MongoDB at ${uri}...`);
  await mongoose.connect(uri);

  console.log('[Seed] Cleaning existing data...');
  await Promise.all([
    Organization.deleteMany({}),
    Store.deleteMany({}),
    Department.deleteMany({}),
    User.deleteMany({}),
    SOPDefinition.deleteMany({}),
    SOPInstance.deleteMany({}),
    AuditLog.deleteMany({}),
  ]);

  console.log('[Seed] Creating Organization & Flagship Store...');
  const org = await Organization.create({
    name: 'AVANI Fashion Retail Group',
    code: 'AVANI',
    isActive: true,
  });

  const flagshipStore = await Store.create({
    organizationId: org._id,
    storeCode: 'AVN-HYD-01',
    name: 'AVANI Flagship Showroom - Banjara Hills',
    address: {
      street: 'Road No. 36, Jubilee Hills / Banjara Hills Border',
      city: 'Hyderabad',
      state: 'Telangana',
      zip: '500034',
    },
    operatingHours: {
      openTime: '09:30',
      closeTime: '21:30',
      handoverShiftTime: '15:00',
    },
    isActive: true,
  });

  console.log('[Seed] Creating Departments...');
  const deptEthnic = await Department.create({
    storeId: flagshipStore._id,
    name: "Women's Ethnic & Sarees",
    code: 'ETHNIC',
    floorNumber: 1,
    isActive: true,
  });

  const deptWestern = await Department.create({
    storeId: flagshipStore._id,
    name: 'Western Wear & Coordinates',
    code: 'WESTERN',
    floorNumber: 1,
    isActive: true,
  });

  const deptBridal = await Department.create({
    storeId: flagshipStore._id,
    name: 'Bridal Couture & Lehengas',
    code: 'BRIDAL',
    floorNumber: 2,
    isActive: true,
  });

  const deptBilling = await Department.create({
    storeId: flagshipStore._id,
    name: 'Billing & Cash Counter',
    code: 'BILLING',
    floorNumber: 1,
    isActive: true,
  });

  const deptTrialRooms = await Department.create({
    storeId: flagshipStore._id,
    name: 'Trial Rooms & Styling Suites',
    code: 'TRIAL_ROOMS',
    floorNumber: 1,
    isActive: true,
  });

  console.log('[Seed] Creating Users across all roles...');
  const passwordHash = await bcrypt.hash('pass123', 10);
  const adminPasswordHash = await bcrypt.hash('admin123', 10);

  const superAdmin = await User.create({
    organizationId: org._id,
    employeeId: 'AVN-ADM-001',
    fullName: 'Kiran Rao (Super Admin)',
    email: 'admin@avani.com',
    passwordHash: adminPasswordHash,
    role: 'SUPER_ADMIN',
    isActive: true,
  });

  const coo = await User.create({
    organizationId: org._id,
    storeId: flagshipStore._id,
    employeeId: 'AVN-EXEC-001',
    fullName: 'Rajesh Varma (COO / Owner)',
    email: 'coo@avani.com',
    passwordHash,
    role: 'OWNER_COO',
    isActive: true,
  });

  const regionalMgr = await User.create({
    organizationId: org._id,
    storeId: flagshipStore._id,
    employeeId: 'AVN-REG-001',
    fullName: 'Meera Nambiar (Regional Manager)',
    email: 'regional@avani.com',
    passwordHash,
    role: 'REGIONAL_MANAGER',
    isActive: true,
  });

  const storeMgr = await User.create({
    organizationId: org._id,
    storeId: flagshipStore._id,
    employeeId: 'AVN-MGR-001',
    fullName: 'Suresh Reddy (Store Manager)',
    email: 'storemanager@avani.com',
    passwordHash,
    role: 'STORE_MANAGER',
    isActive: true,
    currentShift: { isClockedIn: true, clockInTime: new Date() },
  });

  const supervisor = await User.create({
    organizationId: org._id,
    storeId: flagshipStore._id,
    departmentId: deptEthnic._id,
    employeeId: 'AVN-SUP-001',
    fullName: 'Pooja Sharma (Floor Supervisor)',
    email: 'supervisor@avani.com',
    passwordHash,
    role: 'FLOOR_SUPERVISOR',
    isActive: true,
    currentShift: { isClockedIn: true, clockInTime: new Date() },
  });

  // Assign supervisor to departments
  deptEthnic.supervisorId = supervisor._id as any;
  await deptEthnic.save();
  deptTrialRooms.supervisorId = supervisor._id as any;
  await deptTrialRooms.save();

  const associate1 = await User.create({
    organizationId: org._id,
    storeId: flagshipStore._id,
    departmentId: deptTrialRooms._id,
    employeeId: 'AVN-EMP-101',
    fullName: 'Anita Deshmukh (Retail Associate)',
    email: 'anita@avani.com',
    passwordHash,
    role: 'EMPLOYEE',
    isActive: true,
    currentShift: { isClockedIn: true, clockInTime: new Date() },
  });

  const associate2 = await User.create({
    organizationId: org._id,
    storeId: flagshipStore._id,
    departmentId: deptEthnic._id,
    employeeId: 'AVN-EMP-102',
    fullName: 'Rahul Verma (Retail Associate)',
    email: 'rahul@avani.com',
    passwordHash,
    role: 'EMPLOYEE',
    isActive: true,
    currentShift: { isClockedIn: true, clockInTime: new Date() },
  });

  const associate3 = await User.create({
    organizationId: org._id,
    storeId: flagshipStore._id,
    departmentId: deptBilling._id,
    employeeId: 'AVN-EMP-103',
    fullName: 'Priya Iyer (Cashier & Billing Associate)',
    email: 'priya@avani.com',
    passwordHash,
    role: 'EMPLOYEE',
    isActive: true,
    currentShift: { isClockedIn: true, clockInTime: new Date() },
  });

  console.log('[Seed] Creating SOP Library Templates...');

  // 1. Morning Opening Readiness
  const sopOpening = await SOPDefinition.create({
    organizationId: org._id,
    code: 'SOP-OPEN-01',
    title: 'Showroom Morning Opening Readiness',
    description: 'Comprehensive store opening audit covering central HVAC, spotlighting, entrance glass, and customer zone cleanliness.',
    category: 'OPENING',
    priority: 'HIGH',
    triggerType: 'FIXED_SCHEDULE',
    scheduleConfig: { fixedTime: '09:30' },
    applicableDepartments: ['*'],
    applicableRoles: ['FLOOR_SUPERVISOR', 'STORE_MANAGER'],
    currentVersion: '1.0.0',
    versions: [
      {
        version: '1.0.0',
        instructions: 'Conduct full floor inspection 30 minutes before store doors open to customers.',
        checklistItems: [
          { id: 'c1', text: 'Central lighting & spotlight grid operational with zero blown bulbs', isRequired: true, requiresPhoto: true },
          { id: 'c2', text: 'Air conditioning set to standard 22°C ambient showroom temperature', isRequired: true, requiresPhoto: false },
          { id: 'c3', text: 'Showroom entrance glass and brass handles polished and streak-free', isRequired: true, requiresPhoto: true },
          { id: 'c4', text: 'Background ambient music playing at standard 45dB volume level', isRequired: true, requiresPhoto: false },
          { id: 'c5', text: 'Floor associates in official AVANI attire with lapel pins', isRequired: true, requiresPhoto: true },
        ],
        minPhotos: 2,
        maxPhotos: 5,
        aiVerificationEnabled: true,
        aiCriteria: [
          'Verify showroom entrance glass is clear of smudges and handprints',
          'Verify all primary track lighting units are illuminated',
          'Check associate grooming standards against AVANI dress code',
        ],
        timing: { ackDeadlineMinutes: 10, completionDeadlineMinutes: 30 },
        escalationRole: 'STORE_MANAGER',
        publishedAt: new Date(),
        publishedBy: superAdmin._id,
      },
    ],
  });

  // 2. Trial Room Hygiene & Clearance
  const sopTrial = await SOPDefinition.create({
    organizationId: org._id,
    code: 'SOP-TRIAL-01',
    title: 'Trial Room Hygiene & Garment Recovery',
    description: 'Inspect all 6 trial rooms: remove tried garments, sanitize mirrors, check hangers and shoe horns.',
    category: 'DAILY_OPS',
    priority: 'HIGH',
    triggerType: 'FIXED_SCHEDULE',
    scheduleConfig: { fixedTime: '11:30' },
    applicableDepartments: ['TRIAL_ROOMS'],
    applicableRoles: ['EMPLOYEE'],
    currentVersion: '1.0.0',
    versions: [
      {
        version: '1.0.0',
        instructions: 'Ensure every fitting room is in flawless condition for the next customer.',
        checklistItems: [
          { id: 't1', text: 'All previous customer garments cleared and returned to sorting rack', isRequired: true, requiresPhoto: true },
          { id: 't2', text: 'Full-length mirror wiped clean with zero fingerprints or residue', isRequired: true, requiresPhoto: true },
          { id: 't3', text: 'Trial room stool positioned properly and carpet vacuumed', isRequired: true, requiresPhoto: false },
          { id: 't4', text: 'Door lock and privacy latch working smoothly', isRequired: true, requiresPhoto: false },
        ],
        minPhotos: 2,
        maxPhotos: 4,
        aiVerificationEnabled: true,
        aiCriteria: [
          'Confirm no garments left on trial room floor or hooks',
          'Check mirror reflection clarity and cleanliness',
        ],
        timing: { ackDeadlineMinutes: 5, completionDeadlineMinutes: 15 },
        escalationRole: 'FLOOR_SUPERVISOR',
        publishedAt: new Date(),
        publishedBy: superAdmin._id,
      },
    ],
  });

  // 3. Billing Counter & Cash Register Readiness
  const sopBilling = await SOPDefinition.create({
    organizationId: org._id,
    code: 'SOP-POS-01',
    title: 'Billing Counter & POS Peripheral Verification',
    description: 'Verify thermal receipt printers, EDC card swiping machines, barcode scanners, and cash float balance.',
    category: 'OPENING',
    priority: 'CRITICAL',
    triggerType: 'FIXED_SCHEDULE',
    scheduleConfig: { fixedTime: '09:45' },
    applicableDepartments: ['BILLING'],
    applicableRoles: ['EMPLOYEE'],
    currentVersion: '1.0.0',
    versions: [
      {
        version: '1.0.0',
        instructions: 'Test every POS terminal before first invoice generation.',
        checklistItems: [
          { id: 'b1', text: 'Thermal paper roll loaded with at least 1 backup roll per register', isRequired: true, requiresPhoto: false },
          { id: 'b2', text: 'EDC swipe terminals connected to bank network with test slip printed', isRequired: true, requiresPhoto: true },
          { id: 'b3', text: 'Handheld wireless 2D barcode scanner powered and responsive', isRequired: true, requiresPhoto: false },
          { id: 'b4', text: 'Petty cash opening float verified (INR 5,000 exact change)', isRequired: true, requiresPhoto: true },
        ],
        minPhotos: 2,
        maxPhotos: 3,
        aiVerificationEnabled: true,
        aiCriteria: [
          'Verify EDC terminal display screen shows READY / ONLINE status',
          'Ensure cash drawer is clean, organized and change denominations separated',
        ],
        timing: { ackDeadlineMinutes: 5, completionDeadlineMinutes: 20 },
        escalationRole: 'STORE_MANAGER',
        publishedAt: new Date(),
        publishedBy: superAdmin._id,
      },
    ],
  });

  // 4. Mannequin & Saree Display Presentation
  const sopDisplay = await SOPDefinition.create({
    organizationId: org._id,
    code: 'SOP-DISP-01',
    title: 'Mannequin Styling & Saree Pleating Uniformity',
    description: 'Ensure flagship mannequins display current seasonal collection with precise pleating and zero exposed tags.',
    category: 'DAILY_OPS',
    priority: 'MEDIUM',
    triggerType: 'FIXED_SCHEDULE',
    applicableDepartments: ['ETHNIC', 'BRIDAL'],
    applicableRoles: ['EMPLOYEE', 'FLOOR_SUPERVISOR'],
    currentVersion: '1.0.0',
    versions: [
      {
        version: '1.0.0',
        instructions: 'Inspect all 8 focal mannequins on Floor 1 & 2.',
        checklistItems: [
          { id: 'd1', text: 'Saree pallu pleated according to AVANI luxury guideline (5-inch uniform pleats)', isRequired: true, requiresPhoto: true },
          { id: 'd2', text: 'Price tags and security barcodes concealed beneath inner garment folds', isRequired: true, requiresPhoto: true },
          { id: 'd3', text: 'Jewelry and styling accessories secured firmly', isRequired: true, requiresPhoto: false },
        ],
        minPhotos: 2,
        maxPhotos: 4,
        aiVerificationEnabled: true,
        aiCriteria: [
          'Detect visible retail price tags or barcodes (should be 0)',
          'Check symmetry of mannequin drape and posture',
        ],
        timing: { ackDeadlineMinutes: 10, completionDeadlineMinutes: 25 },
        escalationRole: 'FLOOR_SUPERVISOR',
        publishedAt: new Date(),
        publishedBy: superAdmin._id,
      },
    ],
  });

  // 5. Random Department Cleanliness Inspection
  const sopRandom = await SOPDefinition.create({
    organizationId: org._id,
    code: 'SOP-RAND-01',
    title: 'Surprise Cleanliness & Floor Coverage Audit',
    description: 'Randomly scheduled inspection to check aisle clearance, hanger alignment, and active customer assistance.',
    category: 'RANDOM_AUDIT',
    priority: 'HIGH',
    triggerType: 'RANDOM_WINDOW',
    scheduleConfig: {
      randomFrequencyPerDay: 2,
      windowStart: '11:00',
      windowEnd: '19:00',
    },
    applicableDepartments: ['*'],
    applicableRoles: ['FLOOR_SUPERVISOR'],
    currentVersion: '1.0.0',
    versions: [
      {
        version: '1.0.0',
        instructions: 'Complete unannounced floor walkthrough within 10 minutes of notification.',
        checklistItems: [
          { id: 'r1', text: 'Aisles clear of cardboard boxes, ladders, or loose packaging', isRequired: true, requiresPhoto: true },
          { id: 'r2', text: 'Garment hangers facing uniformly left with equal 2-inch spacing', isRequired: true, requiresPhoto: true },
          { id: 'r3', text: 'At least one associate actively stationed at each floor quadrant', isRequired: true, requiresPhoto: false },
        ],
        minPhotos: 2,
        maxPhotos: 4,
        aiVerificationEnabled: true,
        aiCriteria: [
          'Assess hanger orientation uniformity across visible retail racks',
          'Detect any floor clutter or discarded plastic covers in walking paths',
        ],
        timing: { ackDeadlineMinutes: 3, completionDeadlineMinutes: 10 },
        escalationRole: 'STORE_MANAGER',
        publishedAt: new Date(),
        publishedBy: superAdmin._id,
      },
    ],
  });

  // 6. Night Closing & Cash Vault Reconciliation
  const sopClosing = await SOPDefinition.create({
    organizationId: org._id,
    code: 'SOP-CLOSE-01',
    title: 'Night Store Closing & Cash Vault Reconciliation',
    description: 'Mandatory end-of-day lockup: day sales tally, cash safe drop, AC & lights shutdown, alarm arming.',
    category: 'CLOSING',
    priority: 'CRITICAL',
    triggerType: 'FIXED_SCHEDULE',
    scheduleConfig: { fixedTime: '21:45' },
    applicableDepartments: ['BILLING'],
    applicableRoles: ['STORE_MANAGER'],
    currentVersion: '1.0.0',
    versions: [
      {
        version: '1.0.0',
        instructions: 'Final closing SOP. AI validation with mandatory human executive approval.',
        checklistItems: [
          { id: 'cl1', text: 'Daily sales batch settlement report printed from all 4 EDC card terminals', isRequired: true, requiresPhoto: true },
          { id: 'cl2', text: 'Physical cash matched against POS ledger and deposited in floor safe', isRequired: true, requiresPhoto: true },
          { id: 'cl3', text: 'Central showroom lighting, display spotlights, and HVAC turned off', isRequired: true, requiresPhoto: true },
          { id: 'cl4', text: 'All rear fire exits and primary entrance glass shutter locked with security seal', isRequired: true, requiresPhoto: true },
        ],
        minPhotos: 3,
        maxPhotos: 5,
        aiVerificationEnabled: true,
        aiCriteria: [
          'Verify credit card batch settlement report total visible',
          'Verify perimeter security shutter lock positioned and fastened',
        ],
        timing: { ackDeadlineMinutes: 5, completionDeadlineMinutes: 30 },
        escalationRole: 'OWNER_COO',
        publishedAt: new Date(),
        publishedBy: superAdmin._id,
      },
    ],
  });

  console.log('[Seed] Creating initial active tasks (SOP instances)...');
  const now = new Date();

  // Task 1: In Progress with Anita (Trial Room Hygiene)
  const task1 = await SOPInstance.create({
    organizationId: org._id,
    storeId: flagshipStore._id,
    departmentId: deptTrialRooms._id,
    sopDefinitionId: sopTrial._id,
    sopVersion: '1.0.0',
    assignedUserId: associate1._id,
    assignedByUserId: supervisor._id,
    title: sopTrial.title,
    category: sopTrial.category,
    priority: sopTrial.priority,
    status: 'IN_PROGRESS',
    isOverdue: false,
    escalationLevel: 0,
    timestamps: {
      assignedAt: new Date(now.getTime() - 8 * 60 * 1000),
      ackDeadline: new Date(now.getTime() - 3 * 60 * 1000),
      acknowledgedAt: new Date(now.getTime() - 6 * 60 * 1000),
      startedAt: new Date(now.getTime() - 6 * 60 * 1000),
      completionDeadline: new Date(now.getTime() + 15 * 60 * 1000),
    },
    checklistSnapshot: sopTrial.versions[0].checklistItems,
  });

  // Task 2: Assigned to Rahul (Display Saree Pleating) - Needs Acknowledgment
  const task2 = await SOPInstance.create({
    organizationId: org._id,
    storeId: flagshipStore._id,
    departmentId: deptEthnic._id,
    sopDefinitionId: sopDisplay._id,
    sopVersion: '1.0.0',
    assignedUserId: associate2._id,
    assignedByUserId: supervisor._id,
    title: sopDisplay.title,
    category: sopDisplay.category,
    priority: sopDisplay.priority,
    status: 'ASSIGNED',
    isOverdue: false,
    escalationLevel: 0,
    timestamps: {
      assignedAt: new Date(now.getTime() - 2 * 60 * 1000),
      ackDeadline: new Date(now.getTime() + 8 * 60 * 1000),
      completionDeadline: new Date(now.getTime() + 25 * 60 * 1000),
    },
    checklistSnapshot: sopDisplay.versions[0].checklistItems,
  });

  // Task 3: Urgent Billing Check - Overdue Acknowledgment Example
  const task3 = await SOPInstance.create({
    organizationId: org._id,
    storeId: flagshipStore._id,
    departmentId: deptBilling._id,
    sopDefinitionId: sopBilling._id,
    sopVersion: '1.0.0',
    assignedUserId: associate3._id,
    assignedByUserId: storeMgr._id,
    title: 'Urgent: Billing Counter & POS Peripheral Verification',
    category: 'OPENING',
    priority: 'CRITICAL',
    status: 'ASSIGNED',
    isOverdue: true,
    escalationLevel: 1,
    timestamps: {
      assignedAt: new Date(now.getTime() - 25 * 60 * 1000),
      ackDeadline: new Date(now.getTime() - 15 * 60 * 1000), // Overdue!
      completionDeadline: new Date(now.getTime() + 5 * 60 * 1000),
    },
    checklistSnapshot: sopBilling.versions[0].checklistItems,
  });

  // Task 4: Verified Opening Checklist (Approved)
  const task4 = await SOPInstance.create({
    organizationId: org._id,
    storeId: flagshipStore._id,
    departmentId: deptEthnic._id,
    sopDefinitionId: sopOpening._id,
    sopVersion: '1.0.0',
    assignedUserId: supervisor._id,
    assignedByUserId: storeMgr._id,
    title: sopOpening.title,
    category: sopOpening.category,
    priority: sopOpening.priority,
    status: 'APPROVED',
    isOverdue: false,
    escalationLevel: 0,
    timestamps: {
      assignedAt: new Date(now.getTime() - 120 * 60 * 1000),
      ackDeadline: new Date(now.getTime() - 110 * 60 * 1000),
      acknowledgedAt: new Date(now.getTime() - 115 * 60 * 1000),
      startedAt: new Date(now.getTime() - 115 * 60 * 1000),
      submittedAt: new Date(now.getTime() - 95 * 60 * 1000),
      verifiedAt: new Date(now.getTime() - 93 * 60 * 1000),
      completionDeadline: new Date(now.getTime() - 90 * 60 * 1000),
      closedAt: new Date(now.getTime() - 93 * 60 * 1000),
    },
    checklistSnapshot: sopOpening.versions[0].checklistItems,
    submission: {
      checklistAnswers: new Map([
        ['c1', true],
        ['c2', true],
        ['c3', true],
        ['c4', true],
        ['c5', true],
      ]),
      photoEvidenceUrls: [
        'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1567401893414-76b7b1e5a7a5?auto=format&fit=crop&w=800&q=80',
      ],
      employeeNotes: 'Opening inspection completed on schedule. Spotlights and HVAC fully verified.',
    },
    aiResult: {
      overallOutcome: 'AI_VERIFIED',
      confidence: 0.96,
      observations: 'Showroom entrance and spotlight grid meet AVANI 5-star brand presentation criteria.',
      criteriaDetails: [
        { criterion: 'Verify showroom entrance glass is clear', status: 'PASSED', notes: 'Zero smudges detected' },
        { criterion: 'Verify all track lighting units illuminated', status: 'PASSED', notes: 'Full illumination' },
      ],
      reviewedAt: new Date(now.getTime() - 93 * 60 * 1000),
    },
  });

  console.log('[Seed] Inserting initial audit trail records...');
  await AuditLog.create([
    {
      organizationId: org._id,
      storeId: flagshipStore._id,
      actorName: 'SYSTEM',
      actorRole: 'SCHEDULER',
      action: 'SYSTEM_SEEDED_INITIAL_RETAIL_ENVIRONMENT',
      entityType: 'STORE',
      entityId: flagshipStore._id,
      details: { storeCode: flagshipStore.storeCode, departmentsCount: 5 },
    },
    {
      organizationId: org._id,
      storeId: flagshipStore._id,
      actorId: supervisor._id,
      actorName: supervisor.fullName,
      actorRole: supervisor.role,
      action: 'TASK_VERIFIED_AND_APPROVED',
      entityType: 'SOP_INSTANCE',
      entityId: task4._id,
      details: { outcome: 'AI_VERIFIED', score: 0.96 },
    },
  ]);

  console.log('[Seed] Seeding completed successfully!');
  console.log('---------------------------------------------------------');
  console.log('Login credentials for instant testing:');
  console.log('  Super Admin:        admin@avani.com        / admin123');
  console.log('  Owner / COO:        coo@avani.com          / pass123');
  console.log('  Regional Manager:   regional@avani.com     / pass123');
  console.log('  Store Manager:      storemanager@avani.com / pass123');
  console.log('  Floor Supervisor:   supervisor@avani.com   / pass123');
  console.log('  Associate (Anita):  anita@avani.com        / pass123');
  console.log('  Associate (Rahul):  rahul@avani.com        / pass123');
  console.log('  Associate (Priya):  priya@avani.com        / pass123');
  console.log('---------------------------------------------------------');

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('[Seed] Error during seeding:', err);
  process.exit(1);
});
