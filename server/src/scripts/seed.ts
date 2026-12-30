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
import { Notification } from '../models/Notification.js';
import { MediaFile } from '../models/MediaFile.js';

async function seed() {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/avani_sop_db';
  const safeUri = uri.replace(/\/\/([^:]+):([^@]+)@/, '//$1:***@');
  console.log(`[Seed] Connecting to MongoDB at ${safeUri}...`);
  await mongoose.connect(uri);

  console.log('[Seed] Clearing ALL existing collections...');
  await Promise.all([
    Organization.deleteMany({}),
    Store.deleteMany({}),
    Department.deleteMany({}),
    User.deleteMany({}),
    SOPDefinition.deleteMany({}),
    SOPInstance.deleteMany({}),
    AuditLog.deleteMany({}),
    Notification.deleteMany({}),
    MediaFile.deleteMany({}),
  ]);

  // Drop stray empty collection named 'avaniSOP' if it exists
  const db = mongoose.connection.db;
  if (db) {
    const existing = await db.listCollections({ name: 'avaniSOP' }).toArray();
    if (existing.length > 0) {
      await db.dropCollection('avaniSOP');
      console.log('[Seed] Dropped stray empty avaniSOP collection.');
    }
  }

  console.log('[Seed] Creating Organization & Palakollu Store...');
  const org = await Organization.create({
    name: 'AVANI Fashion Retail Group',
    code: 'AVANI',
    isActive: true,
  });

  const palakolluStore = await Store.create({
    organizationId: org._id,
    storeCode: 'AVN-PLK-01',
    name: 'AVANI Showroom - Palakollu',
    address: {
      street: 'Main Road, Palakollu',
      city: 'Palakollu',
      state: 'Andhra Pradesh',
      zip: '534260',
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
    storeId: palakolluStore._id,
    name: "Women's Ethnic & Sarees",
    code: 'ETHNIC',
    floorNumber: 1,
    isActive: true,
  });

  const deptWestern = await Department.create({
    storeId: palakolluStore._id,
    name: 'Western Wear & Coordinates',
    code: 'WESTERN',
    floorNumber: 1,
    isActive: true,
  });

  const deptBridal = await Department.create({
    storeId: palakolluStore._id,
    name: 'Bridal Couture & Lehengas',
    code: 'BRIDAL',
    floorNumber: 2,
    isActive: true,
  });

  const deptBilling = await Department.create({
    storeId: palakolluStore._id,
    name: 'Billing & Cash Counter',
    code: 'BILLING',
    floorNumber: 1,
    isActive: true,
  });

  const deptTrialRooms = await Department.create({
    storeId: palakolluStore._id,
    name: 'Trial Rooms & Styling Suites',
    code: 'TRIAL_ROOMS',
    floorNumber: 1,
    isActive: true,
  });

  console.log('[Seed] Creating Users across all roles for Palakollu Showroom...');
  const defaultPasswordHash = await bcrypt.hash('pass123', 10);
  const superAdminPasswordHash = await bcrypt.hash('Rakesh.k123', 10);
  const storeManagerPasswordHash = await bcrypt.hash('phani.123', 10);
  const floorSupervisorPasswordHash = await bcrypt.hash('karthik.123', 10);

  const superAdmin = await User.create({
    organizationId: org._id,
    storeId: palakolluStore._id,
    employeeId: 'AVN-ADM-001',
    fullName: 'Rakesh Kanuri',
    jobTitle: 'Super Admin',
    email: 'rakesh.k@avani.com',
    passwordHash: superAdminPasswordHash,
    role: 'SUPER_ADMIN',
    isActive: true,
  });

  await User.create({
    organizationId: org._id,
    storeId: palakolluStore._id,
    employeeId: 'AVN-EXEC-001',
    fullName: 'Venkat Rao',
    jobTitle: 'Owner / COO',
    email: 'owner@avani.com',
    passwordHash: defaultPasswordHash,
    role: 'OWNER_COO',
    isActive: true,
  });

  await User.create({
    organizationId: org._id,
    storeId: palakolluStore._id,
    employeeId: 'AVN-REG-001',
    fullName: 'Lakshmi Devi',
    jobTitle: 'Regional Manager',
    email: 'regional@avani.com',
    passwordHash: defaultPasswordHash,
    role: 'REGIONAL_MANAGER',
    isActive: true,
  });

  await User.create({
    organizationId: org._id,
    storeId: palakolluStore._id,
    employeeId: 'AVN-MGR-001',
    fullName: 'Phani',
    jobTitle: 'Store Manager',
    email: 'phani@avani.com',
    passwordHash: storeManagerPasswordHash,
    role: 'STORE_MANAGER',
    isActive: true,
    currentShift: { isClockedIn: false },
  });

  const supervisor = await User.create({
    organizationId: org._id,
    storeId: palakolluStore._id,
    departmentId: deptEthnic._id,
    employeeId: 'AVN-SUP-001',
    fullName: 'Karthik',
    jobTitle: 'Floor Manager / Supervisor',
    email: 'karthik@avani.com',
    passwordHash: floorSupervisorPasswordHash,
    role: 'FLOOR_SUPERVISOR',
    isActive: true,
    currentShift: { isClockedIn: false },
  });

  // Assign supervisor to departments
  deptEthnic.supervisorId = supervisor._id as any;
  await deptEthnic.save();
  deptTrialRooms.supervisorId = supervisor._id as any;
  await deptTrialRooms.save();

  await User.create({
    organizationId: org._id,
    storeId: palakolluStore._id,
    departmentId: deptTrialRooms._id,
    employeeId: 'AVN-EMP-101',
    fullName: 'Sai Kiran',
    jobTitle: 'Retail Associate',
    email: 'saikiran@avani.com',
    passwordHash: defaultPasswordHash,
    role: 'EMPLOYEE',
    isActive: true,
    currentShift: { isClockedIn: false },
  });

  await User.create({
    organizationId: org._id,
    storeId: palakolluStore._id,
    departmentId: deptEthnic._id,
    employeeId: 'AVN-EMP-102',
    fullName: 'Divya Sri',
    jobTitle: 'Retail Associate',
    email: 'divya@avani.com',
    passwordHash: defaultPasswordHash,
    role: 'EMPLOYEE',
    isActive: true,
    currentShift: { isClockedIn: false },
  });

  await User.create({
    organizationId: org._id,
    storeId: palakolluStore._id,
    departmentId: deptBilling._id,
    employeeId: 'AVN-EMP-103',
    fullName: 'Harsha Vardhan',
    jobTitle: 'Cashier & Billing Associate',
    email: 'harsha@avani.com',
    passwordHash: defaultPasswordHash,
    role: 'EMPLOYEE',
    isActive: true,
    currentShift: { isClockedIn: false },
  });

  await User.create({
    organizationId: org._id,
    storeId: palakolluStore._id,
    departmentId: deptWestern._id,
    employeeId: 'AVN-EMP-104',
    fullName: 'Naveen Kumar',
    jobTitle: 'Retail Associate',
    email: 'naveen@avani.com',
    passwordHash: defaultPasswordHash,
    role: 'EMPLOYEE',
    isActive: true,
    currentShift: { isClockedIn: false },
  });

  await User.create({
    organizationId: org._id,
    storeId: palakolluStore._id,
    departmentId: deptBridal._id,
    employeeId: 'AVN-EMP-105',
    fullName: 'Swathi Priya',
    jobTitle: 'Bridal Stylist',
    email: 'swathi@avani.com',
    passwordHash: defaultPasswordHash,
    role: 'EMPLOYEE',
    isActive: true,
    currentShift: { isClockedIn: false },
  });

  console.log('[Seed] Creating SOP Library Templates...');

  // 1. Morning Opening Readiness
  await SOPDefinition.create({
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
  await SOPDefinition.create({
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
  await SOPDefinition.create({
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
  await SOPDefinition.create({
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
  await SOPDefinition.create({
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
  await SOPDefinition.create({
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

  console.log('[Seed] Inserting clean initial audit trail record...');
  await AuditLog.create([
    {
      organizationId: org._id,
      storeId: palakolluStore._id,
      actorName: 'SYSTEM',
      actorRole: 'SCHEDULER',
      action: 'SYSTEM_SEEDED_PALAKOLLU_STORE',
      entityType: 'STORE',
      entityId: palakolluStore._id,
      details: { storeCode: palakolluStore.storeCode, city: 'Palakollu', departmentsCount: 5 },
    },
  ]);

  console.log('[Seed] Seeding completed successfully!');
  console.log('---------------------------------------------------------');
  console.log('Store: AVANI Showroom - Palakollu (AVN-PLK-01)');
  console.log('Users seeded (0 tasks, 0 notifications, 0 media files):');
  console.log('  Super Admin (Rakesh Kanuri):  rakesh.k@avani.com  / Rakesh.k123');
  console.log('  Store Manager (Phani):        phani@avani.com     / phani.123');
  console.log('  Floor Supervisor (Karthik):   karthik@avani.com   / karthik.123');
  console.log('  Owner / COO (Venkat Rao):     owner@avani.com     / pass123');
  console.log('  Regional Mgr (Lakshmi Devi):  regional@avani.com  / pass123');
  console.log('  Employee (Sai Kiran):         saikiran@avani.com  / pass123');
  console.log('  Employee (Divya Sri):         divya@avani.com     / pass123');
  console.log('  Employee (Harsha Vardhan):    harsha@avani.com    / pass123');
  console.log('  Employee (Naveen Kumar):      naveen@avani.com    / pass123');
  console.log('  Employee (Swathi Priya):      swathi@avani.com    / pass123');
  console.log('---------------------------------------------------------');

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('[Seed] Error during seeding:', err);
  process.exit(1);
});
