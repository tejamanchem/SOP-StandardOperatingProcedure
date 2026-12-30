import { Response } from 'express';
import { AutomatedSchedule, IAutomatedSchedule } from '../../models/AutomatedSchedule.js';
import { SOPDefinition } from '../../models/SOPDefinition.js';
import { SOPInstance } from '../../models/SOPInstance.js';
import { User } from '../../models/User.js';
import { Store } from '../../models/Store.js';
import { AuditLog } from '../../models/AuditLog.js';
import { AuthRequest } from '../../middleware/auth.js';
import { UserRole } from '../../auth/roles.js';
import { createNotification } from '../notifications/notifications.controller.js';

function getZonedParts(date: Date, timeZone: string): { dateStr: string; timeStr: string; dayOfWeek: number } {
  const tz = timeZone || 'Asia/Kolkata';
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    weekday: 'short',
  }).formatToParts(date);

  const map: Record<string, string> = {};
  for (const p of parts) {
    if (p.type !== 'literal') map[p.type] = p.value;
  }

  // Some engines emit hour "24" for midnight
  const hh = map.hour === '24' ? '00' : map.hour;
  const dateStr = `${map.year}-${map.month}-${map.day}`;
  const timeStr = `${hh}:${map.minute}`;
  const wdMap: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  const dayOfWeek = wdMap[map.weekday] ?? date.getDay();

  return { dateStr, timeStr, dayOfWeek };
}

async function dispatchScheduleTasks(
  schedule: IAutomatedSchedule,
  triggerLabel: 'AUTO_DAILY' | 'MANUAL_TRIGGER'
): Promise<number> {
  const sop = await SOPDefinition.findById(schedule.sopDefinitionId);
  if (!sop || !sop.versions || sop.versions.length === 0) {
    return 0;
  }

  const latestVersion = sop.versions[0];
  const users = await User.find({
    _id: { $in: schedule.assignedUserIds },
    isActive: true,
    role: { $nin: [UserRole.SUPER_ADMIN, UserRole.OWNER_COO] },
  });

  if (users.length === 0) return 0;

  const now = new Date();
  const ackDeadline = new Date(now.getTime() + (schedule.ackDeadlineMinutes || 15) * 60 * 1000);
  const completionDeadline = new Date(now.getTime() + (schedule.completionDeadlineMinutes || 60) * 60 * 1000);
  let createdCount = 0;

  for (const recipient of users) {
    const task = await SOPInstance.create({
      organizationId: schedule.organizationId,
      storeId: schedule.storeId,
      departmentId: schedule.departmentId || recipient.departmentId,
      sopDefinitionId: sop._id,
      sopVersion: sop.currentVersion || latestVersion.version || '1.0.0',
      assignedUserId: recipient._id,
      assignedByUserId: schedule.createdByUserId,
      title: schedule.name || sop.title,
      category: sop.category,
      priority: schedule.priority || sop.priority || 'HIGH',
      status: 'ASSIGNED',
      isOverdue: false,
      escalationLevel: 0,
      timestamps: {
        assignedAt: now,
        ackDeadline,
        completionDeadline,
      },
      checklistSnapshot: latestVersion.checklistItems || [],
    });

    await AuditLog.create({
      organizationId: schedule.organizationId,
      storeId: schedule.storeId,
      actorName: triggerLabel === 'AUTO_DAILY' ? 'SCHEDULER' : 'ADMIN',
      actorRole: triggerLabel === 'AUTO_DAILY' ? 'AUTOMATED_SOP' : 'SUPER_ADMIN',
      action: 'AUTOMATED_SOP_DISPATCHED',
      entityType: 'SOP_INSTANCE',
      entityId: task._id,
      details: {
        scheduleId: schedule._id,
        sopCode: sop.code,
        assignedTo: recipient.fullName,
        trigger: triggerLabel,
        runTime: schedule.runTime,
      },
    });

    await createNotification({
      recipientUserId: recipient._id,
      type: 'TASK_ASSIGNED',
      title: `Task Assigned: ${task.title}`,
      message: `You have been assigned "${task.title}" (daily schedule ${schedule.runTime}).`,
      relatedEntityType: 'TASK',
      relatedEntityId: task._id,
      actionUrl: `/tasks/${task._id}`,
    });

    createdCount += 1;
  }

  return createdCount;
}

export async function processAutomatedSchedules(): Promise<void> {
  const now = new Date();
  const activeSchedules = await AutomatedSchedule.find({ isActive: true });

  for (const schedule of activeSchedules) {
    try {
      const tz = schedule.timezone || 'Asia/Kolkata';
      const { dateStr, timeStr, dayOfWeek } = getZonedParts(now, tz);

      if (schedule.lastRunDate === dateStr) continue;
      if (Array.isArray(schedule.daysOfWeek) && schedule.daysOfWeek.length > 0 && !schedule.daysOfWeek.includes(dayOfWeek)) {
        continue;
      }
      if (timeStr < schedule.runTime) continue;

      // Atomically claim today's run so concurrent ticks cannot duplicate tasks
      const claimed = await AutomatedSchedule.findOneAndUpdate(
        {
          _id: schedule._id,
          isActive: true,
          lastRunDate: { $ne: dateStr },
        },
        {
          $set: { lastRunDate: dateStr, lastRunAt: now },
        },
        { new: true }
      );

      if (!claimed) continue;

      const created = await dispatchScheduleTasks(claimed, 'AUTO_DAILY');
      claimed.lastRunCreatedCount = created;
      await claimed.save();

      console.log(
        `[Scheduler] Auto-dispatched "${claimed.name}" (${created} task(s)) at ${timeStr} ${tz}`
      );
    } catch (err) {
      console.error(`[Scheduler] Error running schedule ${schedule._id}:`, err);
    }
  }
}

export async function listSchedules(req: AuthRequest, res: Response): Promise<void> {
  try {
    const query: any = {};
    if (req.user?.role === UserRole.STORE_MANAGER && req.user.storeId) {
      query.storeId = req.user.storeId;
    }

    const schedules = await AutomatedSchedule.find(query)
      .populate('sopDefinitionId', 'code title category priority currentVersion')
      .populate('storeId', 'name storeCode')
      .populate('assignedUserIds', 'fullName email role employeeId departmentId')
      .populate('createdByUserId', 'fullName role')
      .sort({ runTime: 1, createdAt: -1 });

    res.json({ success: true, schedules });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function createSchedule(req: AuthRequest, res: Response): Promise<void> {
  try {
    const {
      sopDefinitionId,
      storeId,
      name,
      assignedUserIds,
      runTime,
      daysOfWeek,
      completionDeadlineMinutes,
      ackDeadlineMinutes,
      priority,
      isActive,
      timezone,
    } = req.body;

    if (!sopDefinitionId || !storeId) {
      res.status(400).json({ success: false, message: 'SOP template and store are required.' });
      return;
    }

    if (!runTime || !/^([01]\d|2[0-3]):[0-5]\d$/.test(runTime)) {
      res.status(400).json({ success: false, message: 'Valid daily run time (HH:mm) is required.' });
      return;
    }

    if (!Array.isArray(assignedUserIds) || assignedUserIds.length === 0) {
      res.status(400).json({ success: false, message: 'Select at least one employee to assign daily.' });
      return;
    }

    const duration = Number(completionDeadlineMinutes);
    if (!Number.isFinite(duration) || duration < 1) {
      res.status(400).json({ success: false, message: 'Completion duration must be at least 1 minute.' });
      return;
    }

    const sop = await SOPDefinition.findById(sopDefinitionId);
    if (!sop) {
      res.status(404).json({ success: false, message: 'SOP definition not found.' });
      return;
    }

    const store = await Store.findById(storeId);
    if (!store) {
      res.status(404).json({ success: false, message: 'Store not found.' });
      return;
    }

    if (
      req.user?.role === UserRole.STORE_MANAGER &&
      req.user.storeId &&
      store._id.toString() !== req.user.storeId.toString()
    ) {
      res.status(403).json({ success: false, message: 'You can only schedule SOPs for your assigned store.' });
      return;
    }

    // CRITICAL: Block assigning tasks to SUPER_ADMIN or OWNER_COO
    const recipients = await User.find({ _id: { $in: assignedUserIds }, isActive: true });
    if (recipients.length === 0) {
      res.status(400).json({ success: false, message: 'No active recipients found.' });
      return;
    }
    const blocked = recipients.find(
      (u) => u.role === UserRole.SUPER_ADMIN || u.role === UserRole.OWNER_COO
    );
    if (blocked) {
      res.status(403).json({
        success: false,
        message: `Tasks cannot be assigned to ${blocked.role} accounts (${blocked.fullName}).`,
      });
      return;
    }

    const schedule = await AutomatedSchedule.create({
      organizationId: req.user!.organizationId,
      storeId: store._id,
      sopDefinitionId: sop._id,
      name: (name && name.trim()) || sop.title,
      assignedUserIds: recipients.map((u) => u._id),
      runTime,
      timezone: timezone || 'Asia/Kolkata',
      daysOfWeek: Array.isArray(daysOfWeek) && daysOfWeek.length > 0 ? daysOfWeek : [0, 1, 2, 3, 4, 5, 6],
      ackDeadlineMinutes: Number(ackDeadlineMinutes) > 0 ? Math.round(Number(ackDeadlineMinutes)) : (sop.versions?.[0]?.timing?.ackDeadlineMinutes || 15),
      completionDeadlineMinutes: Math.round(duration),
      priority: priority || sop.priority || 'HIGH',
      isActive: isActive !== false,
      createdByUserId: req.user!._id,
    });

    const populated = await AutomatedSchedule.findById(schedule._id)
      .populate('sopDefinitionId', 'code title category priority currentVersion')
      .populate('storeId', 'name storeCode')
      .populate('assignedUserIds', 'fullName email role employeeId departmentId')
      .populate('createdByUserId', 'fullName role');

    res.status(201).json({ success: true, schedule: populated });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function updateSchedule(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const schedule = await AutomatedSchedule.findById(id);
    if (!schedule) {
      res.status(404).json({ success: false, message: 'Schedule not found.' });
      return;
    }

    if (
      req.user?.role === UserRole.STORE_MANAGER &&
      req.user.storeId &&
      schedule.storeId.toString() !== req.user.storeId.toString()
    ) {
      res.status(403).json({ success: false, message: 'You cannot edit schedules outside your store.' });
      return;
    }

    const {
      sopDefinitionId,
      storeId,
      name,
      assignedUserIds,
      runTime,
      daysOfWeek,
      completionDeadlineMinutes,
      ackDeadlineMinutes,
      priority,
      isActive,
    } = req.body;

    if (runTime !== undefined) {
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(runTime)) {
        res.status(400).json({ success: false, message: 'Valid daily run time (HH:mm) is required.' });
        return;
      }
      schedule.runTime = runTime;
    }

    if (sopDefinitionId) {
      const sop = await SOPDefinition.findById(sopDefinitionId);
      if (!sop) {
        res.status(404).json({ success: false, message: 'SOP definition not found.' });
        return;
      }
      schedule.sopDefinitionId = sop._id;
    }

    if (storeId) {
      schedule.storeId = storeId;
    }

    if (Array.isArray(assignedUserIds)) {
      if (assignedUserIds.length === 0) {
        res.status(400).json({ success: false, message: 'Select at least one employee.' });
        return;
      }
      const recipients = await User.find({ _id: { $in: assignedUserIds }, isActive: true });
      const blocked = recipients.find(
        (u) => u.role === UserRole.SUPER_ADMIN || u.role === UserRole.OWNER_COO
      );
      if (blocked) {
        res.status(403).json({
          success: false,
          message: `Tasks cannot be assigned to ${blocked.role} accounts (${blocked.fullName}).`,
        });
        return;
      }
      schedule.assignedUserIds = recipients.map((u) => u._id);
    }

    if (typeof name === 'string' && name.trim()) schedule.name = name.trim();
    if (Array.isArray(daysOfWeek) && daysOfWeek.length > 0) schedule.daysOfWeek = daysOfWeek;
    if (completionDeadlineMinutes !== undefined && Number(completionDeadlineMinutes) >= 1) {
      schedule.completionDeadlineMinutes = Math.round(Number(completionDeadlineMinutes));
    }
    if (ackDeadlineMinutes !== undefined && Number(ackDeadlineMinutes) >= 1) {
      schedule.ackDeadlineMinutes = Math.round(Number(ackDeadlineMinutes));
    }
    if (priority) schedule.priority = priority;
    if (typeof isActive === 'boolean') schedule.isActive = isActive;

    await schedule.save();

    const populated = await AutomatedSchedule.findById(schedule._id)
      .populate('sopDefinitionId', 'code title category priority currentVersion')
      .populate('storeId', 'name storeCode')
      .populate('assignedUserIds', 'fullName email role employeeId departmentId')
      .populate('createdByUserId', 'fullName role');

    res.json({ success: true, schedule: populated });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function toggleSchedule(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const schedule = await AutomatedSchedule.findById(id);
    if (!schedule) {
      res.status(404).json({ success: false, message: 'Schedule not found.' });
      return;
    }
    schedule.isActive = !schedule.isActive;
    await schedule.save();
    res.json({ success: true, isActive: schedule.isActive, schedule });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function deleteSchedule(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const schedule = await AutomatedSchedule.findByIdAndDelete(id);
    if (!schedule) {
      res.status(404).json({ success: false, message: 'Schedule not found.' });
      return;
    }
    res.json({ success: true, message: 'Automated schedule deleted.' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function runScheduleNow(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const schedule = await AutomatedSchedule.findById(id);
    if (!schedule) {
      res.status(404).json({ success: false, message: 'Schedule not found.' });
      return;
    }

    const created = await dispatchScheduleTasks(schedule, 'MANUAL_TRIGGER');
    const { dateStr } = getZonedParts(new Date(), schedule.timezone || 'Asia/Kolkata');
    schedule.lastRunAt = new Date();
    schedule.lastRunCreatedCount = created;
    // Keep lastRunDate unchanged only if user might still want automatic run? Wait: record it cleanly so we show "Last Run"
    schedule.lastRunDate = dateStr;
    await schedule.save();

    res.json({
      success: true,
      createdCount: created,
      message: `Dispatched ${created} task(s) from "${schedule.name}".`,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}
