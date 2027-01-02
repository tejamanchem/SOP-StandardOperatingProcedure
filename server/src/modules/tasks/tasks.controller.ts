import { Response } from 'express';
import fs from 'fs';
import path from 'path';
import { SOPInstance, TaskStatus } from '../../models/SOPInstance.js';
import { SOPDefinition } from '../../models/SOPDefinition.js';
import { User } from '../../models/User.js';
import { Store } from '../../models/Store.js';
import { Department } from '../../models/Department.js';
import { AuditLog } from '../../models/AuditLog.js';
import { MediaFile } from '../../models/MediaFile.js';
import { AuthRequest } from '../../middleware/auth.js';
import { persistUploadedFile } from '../../middleware/upload.js';
import { createNotification } from '../notifications/notifications.controller.js';
import { accessControl } from '../../auth/access-control.js';
import { UserRole } from '../../auth/roles.js';

// Auto-check deadlines on queries to ensure live overdue states
async function evaluateTaskDeadlines(tasks: any[]) {
  const now = new Date();
  for (const task of tasks) {
    let changed = false;
    if (task.status === 'ASSIGNED' && task.timestamps.ackDeadline < now) {
      if (!task.isOverdue) {
        task.isOverdue = true;
        task.escalationLevel = Math.max(task.escalationLevel, 1);
        changed = true;
      }
    } else if (
      ['ACKNOWLEDGED', 'IN_PROGRESS'].includes(task.status) &&
      task.timestamps.completionDeadline < now
    ) {
      if (!task.isOverdue) {
        task.isOverdue = true;
        task.escalationLevel = Math.max(task.escalationLevel, 1);
        changed = true;
      }
    }
    if (changed) {
      await task.save();
    }
  }
}

const PARENT_POPULATE_FIELDS = 'title status subStatus category fixRound timestamps.submittedAt timestamps.assignedAt';
const CHILD_POPULATE_FIELDS = 'title status subStatus category fixRound timestamps.assignedAt timestamps.completionDeadline timestamps.submittedAt';

async function clearParentFixFlagIfResolved(childTask: any): Promise<void> {
  if (!childTask?.parentTaskId) return;
  const openCount = await SOPInstance.countDocuments({
    parentTaskId: childTask.parentTaskId,
    _id: { $ne: childTask._id },
    status: { $nin: ['APPROVED', 'REJECTED', 'CANCELLED'] },
  });
  if (openCount === 0) {
    // Only clear the parent's fixNeeded indicator — keep parent status & submission untouched
    await SOPInstance.findByIdAndUpdate(childTask.parentTaskId, { $set: { subStatus: null } });
  }
}

export async function getMyTasks(req: AuthRequest, res: Response): Promise<void> {
  try {
    const tasks = await SOPInstance.find({ assignedUserId: req.user?._id })
      .populate('departmentId', 'name code floorNumber')
      .populate('storeId', 'name storeCode')
      .populate('parentTaskId', PARENT_POPULATE_FIELDS)
      .populate('childTaskIds', CHILD_POPULATE_FIELDS)
      .sort({ 'timestamps.assignedAt': -1 });

    await evaluateTaskDeadlines(tasks);

    res.json({ success: true, tasks });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function getStoreTasks(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { status, departmentId, isOverdue, priority, storeId } = req.query;
    let baseFilter: any = {};

    if (status) baseFilter.status = status;
    if (departmentId) baseFilter.departmentId = departmentId;
    if (isOverdue !== undefined) baseFilter.isOverdue = isOverdue === 'true';
    if (priority) baseFilter.priority = priority;
    if (storeId) baseFilter.storeId = storeId;

    // Apply strict organizational scope enforcement
    const filter = accessControl.buildTaskScopeFilter(req.user!, baseFilter);

    const tasks = await SOPInstance.find(filter)
      .populate('assignedUserId', 'fullName employeeId role email')
      .populate('departmentId', 'name code floorNumber')
      .populate('storeId', 'name storeCode')
      .populate('parentTaskId', PARENT_POPULATE_FIELDS)
      .populate('childTaskIds', CHILD_POPULATE_FIELDS)
      .sort({ 'timestamps.assignedAt': -1 });

    await evaluateTaskDeadlines(tasks);

    res.json({ success: true, count: tasks.length, tasks });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function getTaskById(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { taskId } = req.params;
    const task = await SOPInstance.findById(taskId)
      .populate('assignedUserId', 'fullName employeeId role email phone')
      .populate('assignedByUserId', 'fullName role')
      .populate('departmentId', 'name code floorNumber')
      .populate('storeId', 'name storeCode operatingHours')
      .populate('sopDefinitionId')
      .populate('parentTaskId', PARENT_POPULATE_FIELDS)
      .populate('childTaskIds', CHILD_POPULATE_FIELDS);

    if (!task) {
      res.status(404).json({ success: false, message: 'Task instance not found.' });
      return;
    }

    // Organizational Scope Enforcement on single task inspection
    const userRole = req.user?.role;
    const userStoreId = req.user?.storeId ? req.user.storeId.toString() : '';
    const userDeptId = req.user?.departmentId ? req.user.departmentId.toString() : '';

    const taskStoreId = task.storeId && (task.storeId as any)._id
      ? (task.storeId as any)._id.toString()
      : task.storeId?.toString();

    const taskDeptId = task.departmentId && (task.departmentId as any)._id
      ? (task.departmentId as any)._id.toString()
      : task.departmentId?.toString();

    const taskAssigneeId = task.assignedUserId && (task.assignedUserId as any)._id
      ? (task.assignedUserId as any)._id.toString()
      : task.assignedUserId?.toString();

    if (userRole === UserRole.EMPLOYEE) {
      if (taskAssigneeId !== req.user?._id.toString()) {
        res.status(403).json({ success: false, message: 'You are not authorized to view this task.' });
        return;
      }
    } else if (userRole === UserRole.STORE_MANAGER) {
      if (userStoreId && taskStoreId && userStoreId !== taskStoreId) {
        res.status(403).json({ success: false, message: 'You are not authorized to view tasks outside your assigned store.' });
        return;
      }
    } else if (userRole === UserRole.FLOOR_ASSOCIATE || userRole === UserRole.FLOOR_SUPERVISOR) {
      if (userStoreId && taskStoreId && userStoreId !== taskStoreId) {
        res.status(403).json({ success: false, message: 'You are not authorized to view tasks outside your assigned store.' });
        return;
      }
      if (userDeptId && taskDeptId && userDeptId !== taskDeptId) {
        res.status(403).json({ success: false, message: 'You are not authorized to view tasks outside your assigned department.' });
        return;
      }
    }

    res.json({ success: true, task });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function assignTask(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { sopDefinitionId, assignedUserId, storeId, departmentId, customCompletionMinutes } = req.body;

    const assignedUser = await User.findById(assignedUserId);
    if (!assignedUser) {
      res.status(404).json({ success: false, message: 'Target user not found.' });
      return;
    }

    // MANDATORY TASK ASSIGNMENT VALIDATION (Centralized RBAC Engine)
    const assignmentAuth = accessControl.authorizeAssignment(req.user!, assignedUser);
    if (!assignmentAuth.allowed) {
      await AuditLog.create({
        organizationId: req.user?.organizationId,
        storeId: req.user?.storeId,
        actorId: req.user?._id,
        actorName: req.user?.fullName,
        actorRole: req.user?.role,
        action: 'TASK_ASSIGNMENT_BLOCKED',
        entityType: 'USER',
        entityId: assignedUser._id,
        details: {
          targetUser: assignedUser.fullName,
          targetRole: assignedUser.role,
          reason: assignmentAuth.reason,
        },
      });

      res.status(403).json({
        success: false,
        message: assignmentAuth.reason,
      });
      return;
    }

    const sop = await SOPDefinition.findById(sopDefinitionId);
    if (!sop) {
      res.status(404).json({ success: false, message: 'SOP definition not found.' });
      return;
    }

    const latestVersion = sop.versions[sop.versions.length - 1];
    const ackMinutes = latestVersion.timing?.ackDeadlineMinutes || 10;
    const compMinutes = customCompletionMinutes || latestVersion.timing?.completionDeadlineMinutes || 30;

    const now = new Date();
    const ackDeadline = new Date(now.getTime() + ackMinutes * 60 * 1000);
    const compDeadline = new Date(now.getTime() + compMinutes * 60 * 1000);

    // Resolve storeId: Store Managers & Floor Associates are strictly locked to their assigned store
    let targetStoreId =
      req.user?.role === UserRole.STORE_MANAGER ||
      req.user?.role === UserRole.FLOOR_ASSOCIATE ||
      req.user?.role === UserRole.FLOOR_SUPERVISOR
        ? req.user.storeId
        : storeId || assignedUser.storeId || req.user?.storeId;

    if (!targetStoreId) {
      const defaultStore = await Store.findOne({ isActive: true });
      if (defaultStore) {
        targetStoreId = defaultStore._id;
      }
    }

    if (!targetStoreId) {
      res.status(400).json({
        success: false,
        message: 'Could not determine storeId for this task assignment. Please select a valid store.',
      });
      return;
    }

    // Resolve departmentId
    let targetDeptId =
      (req.user?.role === UserRole.FLOOR_ASSOCIATE || req.user?.role === UserRole.FLOOR_SUPERVISOR)
        ? req.user.departmentId
        : departmentId || assignedUser.departmentId;

    if (!targetDeptId) {
      const defaultDept = await Department.findOne({ storeId: targetStoreId, isActive: true });
      if (defaultDept) {
        targetDeptId = defaultDept._id;
      }
    }

    const task = new SOPInstance({
      organizationId: req.user?.organizationId || sop.organizationId,
      storeId: targetStoreId,
      departmentId: targetDeptId,
      sopDefinitionId: sop._id,
      sopVersion: latestVersion.version,
      assignedUserId: assignedUser._id,
      assignedByUserId: req.user?._id,
      title: sop.title,
      category: sop.category,
      priority: sop.priority,
      status: 'ASSIGNED',
      timestamps: {
        assignedAt: now,
        ackDeadline,
        completionDeadline: compDeadline,
      },
      checklistSnapshot: latestVersion.checklistItems.map((item) => ({
        id: item.id,
        text: item.text,
        isRequired: item.isRequired,
        requiresPhoto: item.requiresPhoto,
      })),
    });

    await task.save();

    await AuditLog.create({
      organizationId: task.organizationId,
      storeId: task.storeId,
      actorId: req.user?._id,
      actorName: req.user?.fullName,
      actorRole: req.user?.role,
      action: 'TASK_ASSIGNED',
      entityType: 'SOP_INSTANCE',
      entityId: task._id,
      details: {
        assignedTo: assignedUser.fullName,
        assignedToRole: assignedUser.role,
        sopTitle: sop.title,
        ackDeadline,
        completionDeadline: compDeadline,
      },
    });

    // Create in-app notification for assigned user
    await createNotification({
      recipientUserId: assignedUser._id,
      type: 'TASK_ASSIGNED',
      title: `New Task Assigned: ${sop.title}`,
      message: `You have been assigned "${sop.title}" (${sop.category}). Please review and begin execution.`,
      relatedEntityType: 'TASK',
      relatedEntityId: task._id,
      actionUrl: `/tasks/${task._id}`,
      deduplicationKey: `assign_${task._id}`,
    });

    res.status(201).json({ success: true, task });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function acknowledgeTask(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { taskId } = req.params;
    const task = await SOPInstance.findById(taskId);
    if (!task) {
      res.status(404).json({ success: false, message: 'Task not found.' });
      return;
    }

    if (task.assignedUserId.toString() !== req.user?._id.toString() && req.user?.role === UserRole.EMPLOYEE) {
      res.status(403).json({ success: false, message: 'You are not assigned to this task.' });
      return;
    }

    task.status = 'IN_PROGRESS';
    task.timestamps.acknowledgedAt = new Date();
    task.timestamps.startedAt = new Date();
    if (task.timestamps.completionDeadline > new Date()) {
      task.isOverdue = false;
    }

    await task.save();

    await AuditLog.create({
      organizationId: task.organizationId,
      storeId: task.storeId,
      actorId: req.user?._id,
      actorName: req.user?.fullName,
      actorRole: req.user?.role,
      action: 'TASK_ACKNOWLEDGED',
      entityType: 'SOP_INSTANCE',
      entityId: task._id,
    });

    res.json({ success: true, task });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function submitTask(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { taskId } = req.params;
    const rawChecklist = req.body.checklistAnswers ?? req.body.checklistResponses;
    const rawChecklistPhotos = req.body.checklistPhotos;
    const rawPhotos = req.body.photoEvidenceUrls ?? req.body.photos;
    const rawNotes = req.body.employeeNotes ?? req.body.notes ?? '';

    const task = await SOPInstance.findById(taskId);
    if (!task) {
      res.status(404).json({ success: false, message: 'Task not found.' });
      return;
    }

    if (task.assignedUserId.toString() !== req.user?._id.toString() && req.user?.role === UserRole.EMPLOYEE) {
      res.status(403).json({ success: false, message: 'You are not authorized to submit this task.' });
      return;
    }

    // Update submission details (accepts both frontend and legacy API field names)
    const answersMap = new Map<string, boolean>();
    if (Array.isArray(rawChecklist)) {
      rawChecklist.forEach((r: any) => {
        if (r?.itemId) answersMap.set(r.itemId, Boolean(r.isCompleted));
      });
    } else if (rawChecklist && typeof rawChecklist === 'object') {
      Object.entries(rawChecklist).forEach(([k, v]) => {
        answersMap.set(k, Boolean(v));
      });
    }

    // Per-checklist-item photo evidence map
    const checklistPhotosMap = new Map<string, string[]>();
    if (rawChecklistPhotos && typeof rawChecklistPhotos === 'object' && !Array.isArray(rawChecklistPhotos)) {
      Object.entries(rawChecklistPhotos).forEach(([itemId, urls]) => {
        if (Array.isArray(urls)) {
          const clean = urls.filter((u): u is string => typeof u === 'string' && u.trim().length > 0);
          if (clean.length > 0) checklistPhotosMap.set(itemId, clean);
        }
      });
    }

    const photoUrls = Array.isArray(rawPhotos)
      ? rawPhotos
          .map((p: any) => (typeof p === 'string' ? p : p?.url || p?.fileUrl))
          .filter((u: any): u is string => typeof u === 'string' && u.trim().length > 0)
      : [];

    task.submission = {
      checklistAnswers: answersMap,
      checklistPhotos: checklistPhotosMap,
      photoEvidenceUrls: photoUrls,
      employeeNotes: typeof rawNotes === 'string' ? rawNotes : '',
    };

    const wasFixNeeded = task.subStatus === 'fixNeeded';
    task.status = 'SUBMITTED';
    task.subStatus = null;
    task.timestamps.submittedAt = new Date();

    await task.save();

    await AuditLog.create({
      organizationId: task.organizationId,
      storeId: task.storeId,
      actorId: req.user?._id,
      actorName: req.user?.fullName,
      actorRole: req.user?.role,
      action: wasFixNeeded ? 'TASK_RESUBMITTED_AFTER_FIX' : 'TASK_SUBMITTED',
      entityType: 'SOP_INSTANCE',
      entityId: task._id,
    });

    // Notify Super Admin reviewers
    const superAdmins = await User.find({ role: UserRole.SUPER_ADMIN, isActive: true });
    for (const admin of superAdmins) {
      await createNotification({
        recipientUserId: admin._id,
        type: 'TASK_SUBMITTED',
        title: wasFixNeeded
          ? `Fixed Submission Ready: ${task.title}`
          : `Submission Awaiting Approval: ${task.title}`,
        message: `${req.user?.fullName} has submitted evidence for "${task.title}". Your executive sign-off is required.`,
        relatedEntityType: 'TASK',
        relatedEntityId: task._id,
        actionUrl: `/submissions`,
        deduplicationKey: wasFixNeeded ? `resub_${task._id}_${Date.now()}` : `sub_${task._id}`,
      });
    }

    res.json({
      success: true,
      message: 'Task submitted for Super Admin review.',
      task,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function uploadEvidencePhoto(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.file) {
      res.status(400).json({ success: false, message: 'No file uploaded.' });
      return;
    }

    const saved = await persistUploadedFile(req.file, req.user?._id);
    res.json({
      success: true,
      fileUrl: saved.fileUrl,
      fileName: saved.filename,
      size: saved.size,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function reviewTask(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { taskId } = req.params;
    const decision = req.body.decision || req.body.action;
    const remarks = typeof req.body.remarks === 'string' ? req.body.remarks.trim() : '';
    const voiceUrl = typeof req.body.voiceUrl === 'string' ? req.body.voiceUrl.trim() : '';
    const parsedDur =
      req.body.voiceDurationSec !== undefined && req.body.voiceDurationSec !== null && req.body.voiceDurationSec !== ''
        ? Number(req.body.voiceDurationSec)
        : NaN;
    const voiceDurationSec = Number.isFinite(parsedDur) ? Math.max(0, Math.round(parsedDur)) : undefined;

    if (!['APPROVED', 'REJECTED', 'CORRECTION_REQUIRED'].includes(decision)) {
      res.status(400).json({ success: false, message: 'Invalid review decision.' });
      return;
    }

    // MANDATORY SUBMISSION APPROVAL VALIDATION (Only Super Admin can review)
    const reviewAuth = accessControl.authorizeSubmissionReview(req.user!, decision);
    if (!reviewAuth.allowed) {
      await AuditLog.create({
        organizationId: req.user?.organizationId,
        storeId: req.user?.storeId,
        actorId: req.user?._id,
        actorName: req.user?.fullName,
        actorRole: req.user?.role,
        action: 'SUBMISSION_REVIEW_UNAUTHORIZED',
        entityType: 'SOP_INSTANCE',
        entityId: taskId as any,
        details: { attemptedDecision: decision, reason: reviewAuth.reason },
      });

      res.status(403).json({ success: false, message: reviewAuth.reason });
      return;
    }

    // MANDATORY REJECTION REASON CHECK
    if (decision === 'REJECTED' && !remarks && !voiceUrl) {
      res.status(400).json({
        success: false,
        message: 'A rejection reason is mandatory when rejecting a submission.',
      });
      return;
    }

    // MANDATORY COMMENT OR VOICE RECORDING WHEN ASKING FOR FIX
    if (decision === 'CORRECTION_REQUIRED' && !remarks && !voiceUrl) {
      res.status(400).json({
        success: false,
        message: 'A comment or voice recording is required when asking for a fix.',
      });
      return;
    }

    const task = await SOPInstance.findById(taskId);
    if (!task) {
      res.status(404).json({ success: false, message: 'Task not found.' });
      return;
    }

    // ── CORRECTION_REQUIRED: Leave previous task intact & spawn a linked CHILD fix task ──
    if (decision === 'CORRECTION_REQUIRED') {
      const rawItemIds: string[] = Array.isArray(req.body.fixItemIds)
        ? req.body.fixItemIds.filter((id: any): id is string => typeof id === 'string' && id.trim().length > 0)
        : [];
      const uniqueItemIds = Array.from(new Set(rawItemIds));

      let selectedChecklist = task.checklistSnapshot || [];
      if (selectedChecklist.length > 0) {
        const matched = selectedChecklist.filter((item) => uniqueItemIds.includes(item.id));
        if (matched.length === 0) {
          res.status(400).json({
            success: false,
            message: 'Please select at least one checklist item that needs to be fixed.',
          });
          return;
        }
        selectedChecklist = matched.map((item) => ({
          id: item.id,
          text: item.text,
          isRequired: true,
          requiresPhoto: item.requiresPhoto,
        }));
      }

      const now = new Date();
      const fixRound = (task.fixRound || 0) + 1;
      const baseTitle = task.title.replace(/^Fix #\d+:\s*/i, '');
      const childTitle = `Fix #${fixRound}: ${baseTitle}`;
      const ackDeadline = new Date(now.getTime() + 30 * 60 * 1000);
      const completionDeadline = new Date(now.getTime() + 120 * 60 * 1000);

      const childTask = new SOPInstance({
        organizationId: task.organizationId,
        storeId: task.storeId,
        departmentId: task.departmentId,
        sopDefinitionId: task.sopDefinitionId,
        sopVersion: task.sopVersion,
        assignedUserId: task.assignedUserId,
        assignedByUserId: req.user!._id,
        parentTaskId: task._id,
        rootTaskId: task.rootTaskId || task._id,
        fixRound,
        title: childTitle,
        category: task.category,
        priority: task.priority,
        status: 'ASSIGNED',
        subStatus: 'fixNeeded',
        timestamps: {
          assignedAt: now,
          ackDeadline,
          completionDeadline,
        },
        checklistSnapshot: selectedChecklist,
        fixRequest: {
          parentTaskId: task._id,
          requestedByUserId: req.user!._id,
          requestedByName: req.user!.fullName,
          remarks: remarks || (voiceUrl ? 'See attached voice feedback.' : ''),
          voiceUrl: voiceUrl || '',
          voiceDurationSec,
          selectedItemIds: selectedChecklist.map((c) => c.id),
          requestedAt: now,
        },
        comments:
          remarks || voiceUrl
            ? [
                {
                  authorUserId: req.user!._id,
                  authorName: req.user!.fullName,
                  authorRole: req.user!.role,
                  text: remarks || '',
                  voiceUrl: voiceUrl || '',
                  voiceDurationSec,
                  createdAt: now,
                },
              ]
            : [],
      });

      await childTask.save();

      // Keep the previous (parent) task's status, submission, checklist & answers UNCHANGED.
      // Only mark subStatus = 'fixNeeded' and attach the child task reference.
      task.subStatus = 'fixNeeded';
      if (!task.childTaskIds) task.childTaskIds = [];
      task.childTaskIds.push(childTask._id as any);
      if (!task.comments) task.comments = [];
      task.comments.push({
        authorUserId: req.user!._id,
        authorName: req.user!.fullName,
        authorRole: req.user!.role,
        text: remarks
          ? `[Fix #${fixRound} created for ${selectedChecklist.length} item(s)] ${remarks}`
          : `[Fix #${fixRound} created for ${selectedChecklist.length} item(s)]`,
        voiceUrl: voiceUrl || '',
        voiceDurationSec,
        createdAt: now,
      });
      await task.save();

      await AuditLog.create({
        organizationId: task.organizationId,
        storeId: task.storeId,
        actorId: req.user?._id,
        actorName: req.user?.fullName,
        actorRole: req.user?.role,
        action: 'TASK_FIX_CHILD_CREATED',
        entityType: 'SOP_INSTANCE',
        entityId: task._id,
        details: {
          childTaskId: childTask._id,
          fixRound,
          selectedItemIds: selectedChecklist.map((c) => c.id),
          remarks,
          hasVoice: Boolean(voiceUrl),
        },
      });

      await createNotification({
        recipientUserId: task.assignedUserId,
        type: 'RESUBMISSION_REQUESTED',
        title: `Fix Needed (#${fixRound}): ${baseTitle}`,
        message: remarks
          ? `${selectedChecklist.length} item(s) to fix: "${remarks}"`
          : `Reviewer attached voice feedback for ${selectedChecklist.length} item(s) to fix.`,
        relatedEntityType: 'TASK',
        relatedEntityId: childTask._id,
        actionUrl: `/tasks/${childTask._id}`,
      });

      const populatedParent = await SOPInstance.findById(task._id)
        .populate('parentTaskId', PARENT_POPULATE_FIELDS)
        .populate('childTaskIds', CHILD_POPULATE_FIELDS);
      const populatedChild = await SOPInstance.findById(childTask._id)
        .populate('assignedUserId', 'fullName employeeId role email')
        .populate('departmentId', 'name code floorNumber')
        .populate('storeId', 'name storeCode')
        .populate('parentTaskId', PARENT_POPULATE_FIELDS);

      res.json({
        success: true,
        message: `Fix task "${childTitle}" created and linked to this task.`,
        task: populatedParent || task,
        childTask: populatedChild || childTask,
      });
      return;
    }

    task.humanReview = {
      reviewerUserId: req.user!._id,
      decision,
      remarks: remarks || (voiceUrl ? 'See attached voice feedback.' : ''),
      voiceUrl,
      reviewedAt: new Date(),
    };

    if (decision === 'APPROVED') {
      task.status = 'APPROVED';
      task.subStatus = null;
      task.timestamps.closedAt = new Date();
    } else if (decision === 'REJECTED') {
      task.status = 'REJECTED';
      task.subStatus = null;
      task.timestamps.closedAt = new Date();
    }

    // Attach reviewer feedback comment / voice recording directly to task thread
    if (decision === 'REJECTED' && (remarks || voiceUrl)) {
      if (!task.comments) task.comments = [];
      task.comments.push({
        authorUserId: req.user!._id,
        authorName: req.user!.fullName,
        authorRole: req.user!.role,
        text: remarks || '',
        voiceUrl: voiceUrl || '',
        voiceDurationSec,
        createdAt: new Date(),
      });
    }

    await task.save();

    if (decision === 'APPROVED') {
      await clearParentFixFlagIfResolved(task);
    }

    await AuditLog.create({
      organizationId: task.organizationId,
      storeId: task.storeId,
      actorId: req.user?._id,
      actorName: req.user?.fullName,
      actorRole: req.user?.role,
      action: `TASK_REVIEWED_${decision}`,
      entityType: 'SOP_INSTANCE',
      entityId: task._id,
      details: { decision, subStatus: task.subStatus, remarks, hasVoice: Boolean(voiceUrl) },
    });

    // Notify assigned employee about review outcome
    const notifType: any =
      decision === 'APPROVED' ? 'SUBMISSION_APPROVED' : 'SUBMISSION_REJECTED';

    const notifTitle =
      decision === 'APPROVED'
        ? `Task Approved: ${task.title}`
        : `Task Submission Rejected: ${task.title}`;

    await createNotification({
      recipientUserId: task.assignedUserId,
      type: notifType,
      title: notifTitle,
      message: remarks
        ? `Feedback: "${remarks}"`
        : voiceUrl
        ? `Reviewer attached a voice message for "${task.title}".`
        : `Your submission for "${task.title}" has been marked ${decision.toLowerCase()}.`,
      relatedEntityType: 'TASK',
      relatedEntityId: task._id,
      actionUrl: `/tasks/${task._id}`,
    });

    res.json({ success: true, message: `Task ${decision.toLowerCase()} successfully.`, task });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function reassignTask(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { taskId } = req.params;
    const { newUserId } = req.body;

    if (req.user?.role === UserRole.EMPLOYEE) {
      res.status(403).json({ success: false, message: 'Employees cannot reassign tasks.' });
      return;
    }

    const task = await SOPInstance.findById(taskId);
    if (!task) {
      res.status(404).json({ success: false, message: 'Task not found.' });
      return;
    }

    const newUser = await User.findById(newUserId);
    if (!newUser) {
      res.status(404).json({ success: false, message: 'New assignee not found.' });
      return;
    }

    // Validate reassignment eligibility
    const assignmentAuth = accessControl.authorizeAssignment(req.user!, newUser);
    if (!assignmentAuth.allowed) {
      res.status(403).json({ success: false, message: assignmentAuth.reason });
      return;
    }

    const oldUserId = task.assignedUserId;
    task.assignedUserId = newUser._id;
    task.status = 'ASSIGNED';
    task.isOverdue = false;
    task.escalationLevel = 0;
    task.timestamps.assignedAt = new Date();
    task.timestamps.ackDeadline = new Date(Date.now() + 10 * 60 * 1000);

    await task.save();

    await AuditLog.create({
      organizationId: task.organizationId,
      storeId: task.storeId,
      actorId: req.user?._id,
      actorName: req.user?.fullName,
      actorRole: req.user?.role,
      action: 'TASK_REASSIGNED',
      entityType: 'SOP_INSTANCE',
      entityId: task._id,
      details: { fromUserId: oldUserId, toUserId: newUser._id, toUserName: newUser.fullName },
    });

    await createNotification({
      recipientUserId: newUser._id,
      type: 'TASK_ASSIGNED',
      title: `Task Reassigned: ${task.title}`,
      message: `You have been reassigned the task "${task.title}". Please review and execute.`,
      relatedEntityType: 'TASK',
      relatedEntityId: task._id,
      actionUrl: `/tasks/${task._id}`,
    });

    res.json({ success: true, message: 'Task reassigned successfully.', task });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function manualApproveTask(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { taskId } = req.params;
    const { remarks } = req.body;

    // MANDATORY APPROVAL RESTRICTION: Only Super Admin can approve
    const reviewAuth = accessControl.authorizeSubmissionReview(req.user!, 'APPROVED');
    if (!reviewAuth.allowed) {
      await AuditLog.create({
        organizationId: req.user?.organizationId,
        storeId: req.user?.storeId,
        actorId: req.user?._id,
        actorName: req.user?.fullName,
        actorRole: req.user?.role,
        action: 'MANUAL_APPROVAL_UNAUTHORIZED',
        entityType: 'SOP_INSTANCE',
        entityId: taskId as any,
        details: { reason: reviewAuth.reason },
      });

      res.status(403).json({ success: false, message: reviewAuth.reason });
      return;
    }

    const task = await SOPInstance.findById(taskId);
    if (!task) {
      res.status(404).json({ success: false, message: 'Task not found.' });
      return;
    }

    const reviewerRole = req.user?.role || UserRole.SUPER_ADMIN;
    task.status = 'APPROVED';
    task.subStatus = null;
    task.isOverdue = false;
    task.timestamps.verifiedAt = new Date();
    task.timestamps.closedAt = new Date();
    task.humanReview = {
      reviewerUserId: req.user!._id,
      decision: 'APPROVED',
      remarks: remarks || `Executive manual sign-off by ${reviewerRole}`,
      reviewedAt: new Date(),
    };

    await task.save();
    await clearParentFixFlagIfResolved(task);

    await AuditLog.create({
      organizationId: task.organizationId,
      storeId: task.storeId,
      actorId: req.user?._id,
      actorName: req.user?.fullName,
      actorRole: req.user?.role,
      action: 'MANUAL_EXECUTIVE_APPROVAL',
      entityType: 'SOP_INSTANCE',
      entityId: task._id,
      details: { reviewerRole, remarks: task.humanReview.remarks },
    });

    await createNotification({
      recipientUserId: task.assignedUserId,
      type: 'SUBMISSION_APPROVED',
      title: `Task Approved: ${task.title}`,
      message: `Your task "${task.title}" has been signed off and approved by ${reviewerRole}.`,
      relatedEntityType: 'TASK',
      relatedEntityId: task._id,
      actionUrl: `/tasks/${task._id}`,
    });

    res.json({
      success: true,
      message: 'Task manually approved and verified.',
      task,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function uploadVoiceNote(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.file || !req.file.buffer || req.file.buffer.length === 0) {
      res.status(400).json({ success: false, message: 'No audio file uploaded or recording is empty.' });
      return;
    }

    const saved = await persistUploadedFile(req.file, req.user?._id, 'voice');
    res.json({
      success: true,
      fileUrl: saved.fileUrl,
      fileName: saved.filename,
      size: saved.size,
      mimeType: saved.mimeType,
    });
  } catch (error: any) {
    const status = error.statusCode || error.status || 500;
    res.status(status).json({ success: false, message: error.message || 'Voice upload failed.' });
  }
}

export async function addTaskComment(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { taskId } = req.params;
    const text = typeof req.body.text === 'string' ? req.body.text.trim() : '';
    const voiceUrl = typeof req.body.voiceUrl === 'string' ? req.body.voiceUrl.trim() : '';
    const parsedDur =
      req.body.voiceDurationSec !== undefined && req.body.voiceDurationSec !== null && req.body.voiceDurationSec !== ''
        ? Number(req.body.voiceDurationSec)
        : NaN;
    const voiceDurationSec = Number.isFinite(parsedDur) ? Math.max(0, Math.round(parsedDur)) : undefined;

    if (!text && !voiceUrl) {
      res.status(400).json({
        success: false,
        message: 'Please provide a comment message or a voice recording.',
      });
      return;
    }

    const task = await SOPInstance.findById(taskId);
    if (!task) {
      res.status(404).json({ success: false, message: 'Task not found.' });
      return;
    }

    // Scope enforcement: employees may only comment on their own tasks
    const actor = req.user!;
    if (
      actor.role === UserRole.EMPLOYEE &&
      task.assignedUserId.toString() !== actor._id.toString()
    ) {
      res.status(403).json({ success: false, message: 'You are not authorized to comment on this task.' });
      return;
    }
    if (actor.role === UserRole.STORE_MANAGER && actor.storeId && task.storeId.toString() !== actor.storeId.toString()) {
      res.status(403).json({ success: false, message: 'You cannot comment on tasks outside your store.' });
      return;
    }
    if (
      (actor.role === UserRole.FLOOR_ASSOCIATE || actor.role === UserRole.FLOOR_SUPERVISOR) &&
      actor.departmentId &&
      task.departmentId &&
      task.departmentId.toString() !== actor.departmentId.toString()
    ) {
      res.status(403).json({ success: false, message: 'You cannot comment on tasks outside your department.' });
      return;
    }

    const newComment = {
      authorUserId: actor._id,
      authorName: actor.fullName,
      authorRole: actor.role,
      text,
      voiceUrl,
      voiceDurationSec,
      createdAt: new Date(),
    };

    if (!task.comments) task.comments = [];
    task.comments.push(newComment);
    await task.save();

    const savedComment = task.comments[task.comments.length - 1];

    await AuditLog.create({
      organizationId: task.organizationId,
      storeId: task.storeId,
      actorId: actor._id,
      actorName: actor.fullName,
      actorRole: actor.role,
      action: 'TASK_COMMENT_ADDED',
      entityType: 'SOP_INSTANCE',
      entityId: task._id,
      details: {
        hasText: Boolean(text),
        hasVoice: Boolean(voiceUrl),
        voiceDurationSec,
      },
    });

    // Notify the assigned user (if commenter is someone else) or Super Admins (if commenter is the assignee)
    const isAssignee = task.assignedUserId.toString() === actor._id.toString();
    const label = voiceUrl && text ? 'comment & voice message' : voiceUrl ? 'voice message' : 'comment';

    if (!isAssignee) {
      await createNotification({
        recipientUserId: task.assignedUserId,
        type: 'TASK_COMMENT',
        title: `New ${label}: ${task.title}`,
        message: text
          ? `${actor.fullName}: "${text.slice(0, 120)}"`
          : `${actor.fullName} sent a voice message on "${task.title}".`,
        relatedEntityType: 'TASK',
        relatedEntityId: task._id,
        actionUrl: `/tasks/${task._id}`,
      });
    } else {
      const superAdmins = await User.find({ role: UserRole.SUPER_ADMIN, isActive: true });
      for (const admin of superAdmins) {
        await createNotification({
          recipientUserId: admin._id,
          type: 'TASK_COMMENT',
          title: `New ${label}: ${task.title}`,
          message: text
            ? `${actor.fullName}: "${text.slice(0, 120)}"`
            : `${actor.fullName} attached a voice message on "${task.title}".`,
          relatedEntityType: 'TASK',
          relatedEntityId: task._id,
          actionUrl: `/tasks/${task._id}`,
        });
      }
    }

    res.status(201).json({
      success: true,
      comment: savedComment,
      comments: task.comments,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function deleteTaskComment(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { taskId, commentId } = req.params;
    const actor = req.user!;

    const task = await SOPInstance.findById(taskId);
    if (!task) {
      res.status(404).json({ success: false, message: 'Task not found.' });
      return;
    }

    const idx = (task.comments || []).findIndex(
      (c: any) => c._id && c._id.toString() === commentId
    );
    if (idx === -1) {
      res.status(404).json({ success: false, message: 'Comment or voice message not found.' });
      return;
    }

    const target: any = task.comments![idx];
    const isAuthor = target.authorUserId && target.authorUserId.toString() === actor._id.toString();
    const isSuperAdmin = actor.role === UserRole.SUPER_ADMIN;

    if (!isAuthor && !isSuperAdmin) {
      res.status(403).json({
        success: false,
        message: 'Only the author or Super Admin can delete this comment or voice message.',
      });
      return;
    }

    const voiceUrl: string = target.voiceUrl || '';
    task.comments!.splice(idx, 1);
    await task.save();

    // Clean up orphaned voice media from MongoDB & disk
    if (voiceUrl && voiceUrl.startsWith('/uploads/')) {
      const filename = path.basename(voiceUrl);
      const stillReferenced = await SOPInstance.exists({ 'comments.voiceUrl': voiceUrl });
      if (!stillReferenced) {
        await MediaFile.deleteOne({ filename }).catch(() => {});
        try {
          const uploadDir = path.resolve(process.cwd(), process.env.UPLOAD_DIR || 'uploads');
          const fullPath = path.join(uploadDir, filename);
          if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
        } catch {
          // Non-fatal on ephemeral filesystems
        }
      }
    }

    await AuditLog.create({
      organizationId: task.organizationId,
      storeId: task.storeId,
      actorId: actor._id,
      actorName: actor.fullName,
      actorRole: actor.role,
      action: 'TASK_COMMENT_DELETED',
      entityType: 'SOP_INSTANCE',
      entityId: task._id,
      details: {
        commentId,
        hadVoice: Boolean(voiceUrl),
      },
    });

    res.json({
      success: true,
      message: 'Comment / voice message deleted.',
      comments: task.comments,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}
