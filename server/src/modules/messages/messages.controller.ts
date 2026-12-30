import { Response } from 'express';
import fs from 'fs';
import path from 'path';
import { DirectMessage } from '../../models/DirectMessage.js';
import { CallSession } from '../../models/CallSession.js';
import { User } from '../../models/User.js';
import { MediaFile } from '../../models/MediaFile.js';
import { AuthRequest } from '../../middleware/auth.js';
import { UserRole } from '../../auth/roles.js';
import { createNotification } from '../notifications/notifications.controller.js';

const CALL_RING_TIMEOUT_MS = 45 * 1000;

export async function listContacts(req: AuthRequest, res: Response): Promise<void> {
  try {
    const me = req.user!;
    const users = await User.find({
      organizationId: me.organizationId,
      isActive: true,
      _id: { $ne: me._id },
    })
      .select('fullName email phone role employeeId avatarUrl jobTitle departmentId storeId currentShift')
      .populate('departmentId', 'name code')
      .populate('storeId', 'name storeCode')
      .sort({ fullName: 1 });

    // Aggregate unread counts & last message with each peer
    const contacts = await Promise.all(
      users.map(async (u) => {
        const [unreadCount, lastMessage] = await Promise.all([
          DirectMessage.countDocuments({
            senderId: u._id,
            recipientId: me._id,
            isRead: false,
          }),
          DirectMessage.findOne({
            $or: [
              { senderId: me._id, recipientId: u._id },
              { senderId: u._id, recipientId: me._id },
            ],
          })
            .sort({ createdAt: -1 })
            .select('text voiceUrl senderId createdAt isRead'),
        ]);

        return {
          _id: u._id,
          fullName: u.fullName,
          email: u.email,
          phone: u.phone || '',
          role: u.role,
          employeeId: u.employeeId,
          avatarUrl: u.avatarUrl || '',
          jobTitle: u.jobTitle || '',
          department: u.departmentId,
          store: u.storeId,
          isClockedIn: Boolean(u.currentShift?.isClockedIn),
          unreadCount,
          lastMessage,
        };
      })
    );

    // Sort: unread first, then most recent message, then alphabetical
    contacts.sort((a, b) => {
      if (b.unreadCount !== a.unreadCount) return b.unreadCount - a.unreadCount;
      const aTime = a.lastMessage?.createdAt ? new Date(a.lastMessage.createdAt).getTime() : 0;
      const bTime = b.lastMessage?.createdAt ? new Date(b.lastMessage.createdAt).getTime() : 0;
      if (bTime !== aTime) return bTime - aTime;
      return a.fullName.localeCompare(b.fullName);
    });

    const totalUnread = contacts.reduce((sum, c) => sum + c.unreadCount, 0);
    res.json({ success: true, contacts, totalUnread });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function getUnreadMessageCount(req: AuthRequest, res: Response): Promise<void> {
  try {
    const count = await DirectMessage.countDocuments({
      recipientId: req.user!._id,
      isRead: false,
    });
    res.json({ success: true, count });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function getThread(req: AuthRequest, res: Response): Promise<void> {
  try {
    const me = req.user!;
    const { peerId } = req.params;

    const peer = await User.findById(peerId).select('fullName role phone avatarUrl employeeId isActive');
    if (!peer || !peer.isActive) {
      res.status(404).json({ success: false, message: 'Employee not found.' });
      return;
    }

    // Mark incoming unread messages as read
    await DirectMessage.updateMany(
      { senderId: peer._id, recipientId: me._id, isRead: false },
      { $set: { isRead: true, readAt: new Date() } }
    );

    const messages = await DirectMessage.find({
      $or: [
        { senderId: me._id, recipientId: peer._id },
        { senderId: peer._id, recipientId: me._id },
      ],
    })
      .sort({ createdAt: 1 })
      .limit(200);

    res.json({ success: true, peer, messages });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function sendMessage(req: AuthRequest, res: Response): Promise<void> {
  try {
    const me = req.user!;
    const { peerId } = req.params;
    const text = typeof req.body.text === 'string' ? req.body.text.trim() : '';
    const voiceUrl = typeof req.body.voiceUrl === 'string' ? req.body.voiceUrl.trim() : '';
    const parsedDur =
      req.body.voiceDurationSec !== undefined && req.body.voiceDurationSec !== null && req.body.voiceDurationSec !== ''
        ? Number(req.body.voiceDurationSec)
        : NaN;
    const voiceDurationSec = Number.isFinite(parsedDur) ? Math.max(0, Math.round(parsedDur)) : undefined;

    if (!text && !voiceUrl) {
      res.status(400).json({ success: false, message: 'Please enter a message or record a voice note.' });
      return;
    }

    if (peerId === me._id.toString()) {
      res.status(400).json({ success: false, message: 'Cannot send a message to yourself.' });
      return;
    }

    const peer = await User.findById(peerId);
    if (!peer || !peer.isActive) {
      res.status(404).json({ success: false, message: 'Recipient employee not found.' });
      return;
    }

    const msg = await DirectMessage.create({
      organizationId: me.organizationId,
      senderId: me._id,
      recipientId: peer._id,
      text,
      voiceUrl,
      voiceDurationSec,
      isRead: false,
    });

    await createNotification({
      recipientUserId: peer._id,
      type: 'DIRECT_MESSAGE',
      title: `Message from ${me.fullName}`,
      message: text ? text.slice(0, 120) : `${me.fullName} sent you a voice message.`,
      relatedEntityType: 'MESSAGE',
      relatedEntityId: msg._id,
      actionUrl: `/messages/${me._id}`,
    });

    res.status(201).json({ success: true, message: msg });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function deleteMessage(req: AuthRequest, res: Response): Promise<void> {
  try {
    const me = req.user!;
    const { messageId } = req.params;

    const msg = await DirectMessage.findById(messageId);
    if (!msg) {
      res.status(404).json({ success: false, message: 'Message not found.' });
      return;
    }

    const isSender = msg.senderId.toString() === me._id.toString();
    const isSuperAdmin = me.role === UserRole.SUPER_ADMIN;
    if (!isSender && !isSuperAdmin) {
      res.status(403).json({ success: false, message: 'Only the sender or Super Admin can delete this message.' });
      return;
    }

    const voiceUrl = msg.voiceUrl || '';
    await msg.deleteOne();

    if (voiceUrl && voiceUrl.startsWith('/uploads/')) {
      const filename = path.basename(voiceUrl);
      const stillUsed = await DirectMessage.exists({ voiceUrl });
      if (!stillUsed) {
        await MediaFile.deleteOne({ filename }).catch(() => {});
        try {
          const uploadDir = path.resolve(process.cwd(), process.env.UPLOAD_DIR || 'uploads');
          const full = path.join(uploadDir, filename);
          if (fs.existsSync(full)) fs.unlinkSync(full);
        } catch {}
      }
    }

    res.json({ success: true, deletedId: messageId });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

// --- Free WebRTC Voice Call Signaling ---

export async function startCall(req: AuthRequest, res: Response): Promise<void> {
  try {
    const me = req.user!;
    const { calleeId, offer } = req.body;

    if (!calleeId || !offer) {
      res.status(400).json({ success: false, message: 'Callee and WebRTC offer are required.' });
      return;
    }

    if (calleeId === me._id.toString()) {
      res.status(400).json({ success: false, message: 'Cannot call yourself.' });
      return;
    }

    const callee = await User.findById(calleeId);
    if (!callee || !callee.isActive) {
      res.status(404).json({ success: false, message: 'Employee not available.' });
      return;
    }

    // Close any stale ringing calls from this caller
    await CallSession.updateMany(
      { callerId: me._id, status: 'RINGING' },
      { $set: { status: 'ENDED', endedAt: new Date() } }
    );

    const call = await CallSession.create({
      organizationId: me.organizationId,
      callerId: me._id,
      calleeId: callee._id,
      status: 'RINGING',
      offer,
      callerCandidates: [],
      calleeCandidates: [],
      startedAt: new Date(),
    });

    await createNotification({
      recipientUserId: callee._id,
      type: 'INCOMING_CALL',
      title: `Incoming Call: ${me.fullName}`,
      message: `${me.fullName} is calling you on AVANI SOP.`,
      relatedEntityType: 'MESSAGE',
      relatedEntityId: call._id,
      actionUrl: `/messages/${me._id}`,
    });

    res.status(201).json({ success: true, call });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function getIncomingCall(req: AuthRequest, res: Response): Promise<void> {
  try {
    const me = req.user!;
    const cutoff = new Date(Date.now() - CALL_RING_TIMEOUT_MS);

    // Expire stale ringing calls
    await CallSession.updateMany(
      { calleeId: me._id, status: 'RINGING', startedAt: { $lt: cutoff } },
      { $set: { status: 'MISSED', endedAt: new Date() } }
    );

    const call = await CallSession.findOne({
      calleeId: me._id,
      status: 'RINGING',
      startedAt: { $gte: cutoff },
    })
      .sort({ startedAt: -1 })
      .populate('callerId', 'fullName role employeeId avatarUrl');

    res.json({ success: true, call: call || null });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function getCallStatus(req: AuthRequest, res: Response): Promise<void> {
  try {
    const me = req.user!;
    const { callId } = req.params;
    const call = await CallSession.findById(callId)
      .populate('callerId', 'fullName role employeeId avatarUrl')
      .populate('calleeId', 'fullName role employeeId avatarUrl');

    if (!call) {
      res.status(404).json({ success: false, message: 'Call not found.' });
      return;
    }

    const isParticipant =
      call.callerId._id.toString() === me._id.toString() ||
      call.calleeId._id.toString() === me._id.toString();
    if (!isParticipant) {
      res.status(403).json({ success: false, message: 'Unauthorized call access.' });
      return;
    }

    // Timeout ringing calls automatically
    if (call.status === 'RINGING' && Date.now() - new Date(call.startedAt).getTime() > CALL_RING_TIMEOUT_MS) {
      call.status = 'MISSED';
      call.endedAt = new Date();
      await call.save();
    }

    res.json({ success: true, call });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function answerCall(req: AuthRequest, res: Response): Promise<void> {
  try {
    const me = req.user!;
    const { callId } = req.params;
    const { answer } = req.body;

    const call = await CallSession.findById(callId);
    if (!call) {
      res.status(404).json({ success: false, message: 'Call not found.' });
      return;
    }

    if (call.calleeId.toString() !== me._id.toString()) {
      res.status(403).json({ success: false, message: 'Only the callee can answer.' });
      return;
    }

    if (call.status !== 'RINGING') {
      res.status(400).json({ success: false, message: `Call is no longer ringing (${call.status}).` });
      return;
    }

    call.answer = answer;
    call.status = 'ACCEPTED';
    call.answeredAt = new Date();
    await call.save();

    res.json({ success: true, call });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function addIceCandidate(req: AuthRequest, res: Response): Promise<void> {
  try {
    const me = req.user!;
    const { callId } = req.params;
    const { candidate } = req.body;

    if (!candidate) {
      res.status(400).json({ success: false, message: 'ICE candidate is required.' });
      return;
    }

    const call = await CallSession.findById(callId);
    if (!call) {
      res.status(404).json({ success: false, message: 'Call not found.' });
      return;
    }

    const isCaller = call.callerId.toString() === me._id.toString();
    const isCallee = call.calleeId.toString() === me._id.toString();
    if (!isCaller && !isCallee) {
      res.status(403).json({ success: false, message: 'Unauthorized.' });
      return;
    }

    const field = isCaller ? 'callerCandidates' : 'calleeCandidates';
    await CallSession.updateOne({ _id: call._id }, { $push: { [field]: candidate } });

    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function endCall(req: AuthRequest, res: Response): Promise<void> {
  try {
    const me = req.user!;
    const { callId } = req.params;
    const { reason } = req.body;

    const call = await CallSession.findById(callId);
    if (!call) {
      res.status(404).json({ success: false, message: 'Call not found.' });
      return;
    }

    const isParticipant =
      call.callerId.toString() === me._id.toString() ||
      call.calleeId.toString() === me._id.toString();
    if (!isParticipant) {
      res.status(403).json({ success: false, message: 'Unauthorized.' });
      return;
    }

    if (call.status !== 'ENDED' && call.status !== 'DECLINED' && call.status !== 'MISSED') {
      call.status = reason === 'DECLINED' ? 'DECLINED' : 'ENDED';
      call.endedAt = new Date();
      await call.save();
    }

    res.json({ success: true, status: call.status });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}
