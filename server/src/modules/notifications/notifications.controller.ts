import { Response } from 'express';
import { Types } from 'mongoose';
import { Notification, NotificationType } from '../../models/Notification.js';
import { SOPInstance } from '../../models/SOPInstance.js';
import { User } from '../../models/User.js';
import { AuthRequest } from '../../middleware/auth.js';
import { sendPushToUser } from './push.service.js';

interface CreateNotificationParams {
  recipientUserId: Types.ObjectId | string;
  type: NotificationType;
  title: string;
  message: string;
  relatedEntityType?: 'TASK' | 'SUBMISSION' | 'SOP' | 'MESSAGE';
  relatedEntityId?: Types.ObjectId | string;
  actionUrl?: string;
  deduplicationKey?: string;
}

export async function createNotification(params: CreateNotificationParams) {
  try {
    if (params.deduplicationKey) {
      const exists = await Notification.findOne({ deduplicationKey: params.deduplicationKey });
      if (exists) return exists;
    }

    // Check user's notification preferences if set
    const user = await User.findById(params.recipientUserId);
    if (user && user.notificationPreferences) {
      const prefs = user.notificationPreferences as any;
      if (params.type === 'TASK_ASSIGNED' && prefs.taskAssigned === false) return null;
      if (params.type === 'TASK_DUE_SOON' && prefs.taskDueSoon === false) return null;
      if (params.type === 'TASK_OVERDUE' && prefs.taskOverdue === false) return null;
      if (
        ['SUBMISSION_APPROVED', 'SUBMISSION_REJECTED', 'RESUBMISSION_REQUESTED'].includes(params.type) &&
        prefs.submissionReviews === false
      )
        return null;
    }

    const created = await Notification.create({
      recipientUserId: params.recipientUserId,
      type: params.type,
      title: params.title,
      message: params.message,
      relatedEntityType: params.relatedEntityType || 'TASK',
      relatedEntityId: params.relatedEntityId,
      actionUrl: params.actionUrl,
      deduplicationKey: params.deduplicationKey,
    });

    // Fire optional background FCM push notification (non-blocking)
    sendPushToUser(params.recipientUserId, {
      title: params.title,
      body: params.message,
      data: {
        notificationId: String(created._id),
        type: params.type,
        taskId: params.relatedEntityId ? String(params.relatedEntityId) : '',
      },
    }).catch(() => {});

    return created;
  } catch (error) {
    console.error('Error creating notification:', error);
    return null;
  }
}

export async function getNotifications(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user?._id;
    const { isRead, type, search, page = '1', limit = '20' } = req.query;

    const query: any = { recipientUserId: userId };

    if (isRead !== undefined && isRead !== '') {
      query.isRead = isRead === 'true';
    }

    if (type && typeof type === 'string' && type !== 'ALL') {
      if (type === 'REMINDER') {
        query.type = { $in: ['TASK_DUE_SOON', 'TASK_OVERDUE'] };
      } else if (type === 'ASSIGNMENT') {
        query.type = { $in: ['TASK_ASSIGNED', 'TASK_REASSIGNED'] };
      } else {
        query.type = type;
      }
    }

    if (search && typeof search === 'string') {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { message: { $regex: search, $options: 'i' } },
      ];
    }

    const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit as string, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [total, unreadCount, notifications] = await Promise.all([
      Notification.countDocuments(query),
      Notification.countDocuments({ recipientUserId: userId, isRead: false }),
      Notification.find(query).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
    ]);

    res.json({
      success: true,
      total,
      unreadCount,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum) || 1,
      notifications,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function getUnreadCount(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user?._id;
    const count = await Notification.countDocuments({ recipientUserId: userId, isRead: false });
    res.json({ success: true, count });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function markAsRead(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const notification = await Notification.findOneAndUpdate(
      { _id: id, recipientUserId: req.user?._id },
      { isRead: true, readAt: new Date() },
      { new: true }
    );

    if (!notification) {
      res.status(404).json({ success: false, message: 'Notification not found' });
      return;
    }

    res.json({ success: true, notification });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function markAllAsRead(req: AuthRequest, res: Response): Promise<void> {
  try {
    await Notification.updateMany(
      { recipientUserId: req.user?._id, isRead: false },
      { isRead: true, readAt: new Date() }
    );
    res.json({ success: true, message: 'All notifications marked as read.' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function deleteNotification(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    await Notification.findOneAndDelete({ _id: id, recipientUserId: req.user?._id });
    res.json({ success: true, message: 'Notification deleted.' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function registerPushToken(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { token } = req.body;
    if (!token || typeof token !== 'string' || !token.trim()) {
      res.status(400).json({ success: false, message: 'Valid push token is required.' });
      return;
    }
    await User.findByIdAndUpdate(req.user?._id, {
      $addToSet: { pushTokens: token.trim() },
    });
    res.json({ success: true, message: 'Push token registered.' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function unregisterPushToken(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { token } = req.body;
    if (token && typeof token === 'string') {
      await User.findByIdAndUpdate(req.user?._id, {
        $pull: { pushTokens: token.trim() },
      });
    }
    res.json({ success: true, message: 'Push token removed.' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

// Background Task Reminder Runner
export async function processTaskReminders() {
  try {
    const now = new Date();
    const in30Mins = new Date(now.getTime() + 30 * 60 * 1000);

    // Open active tasks
    const activeTasks = await SOPInstance.find({
      status: { $in: ['ASSIGNED', 'ACKNOWLEDGED', 'IN_PROGRESS', 'CORRECTION_REQUIRED'] },
    }).populate('assignedUserId', 'fullName email role');

    for (const task of activeTasks) {
      if (!task.assignedUserId) continue;

      const compDeadline = new Date(task.timestamps.completionDeadline);

      // Check Overdue condition
      if (compDeadline < now) {
        await createNotification({
          recipientUserId: (task.assignedUserId as any)._id,
          type: 'TASK_OVERDUE',
          title: `Overdue SLA Alert: ${task.title}`,
          message: `Your assigned task "${task.title}" breached its deadline at ${compDeadline.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}. Please submit immediately.`,
          relatedEntityType: 'TASK',
          relatedEntityId: task._id,
          actionUrl: `/tasks/${task._id}`,
          deduplicationKey: `overdue_${task._id}_${compDeadline.toISOString().slice(0, 10)}`,
        });
      }
      // Check Due Soon condition (between now and +30 mins)
      else if (compDeadline <= in30Mins) {
        const remainingMinutes = Math.max(1, Math.round((compDeadline.getTime() - now.getTime()) / 60000));
        await createNotification({
          recipientUserId: (task.assignedUserId as any)._id,
          type: 'TASK_DUE_SOON',
          title: `Task Due Soon: ${task.title}`,
          message: `Task "${task.title}" is due in approximately ${remainingMinutes} minute(s). Please wrap up the checklist.`,
          relatedEntityType: 'TASK',
          relatedEntityId: task._id,
          actionUrl: `/tasks/${task._id}`,
          deduplicationKey: `due_soon_${task._id}`,
        });
      }
    }
  } catch (err) {
    console.error('Error running task reminders:', err);
  }
}
