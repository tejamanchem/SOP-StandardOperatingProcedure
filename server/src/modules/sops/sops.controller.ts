import { Response } from 'express';
import { SOPDefinition } from '../../models/SOPDefinition.js';
import { AuthRequest } from '../../middleware/auth.js';
import { AuditLog } from '../../models/AuditLog.js';

export async function listSOPs(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { category, priority, search } = req.query;
    const filter: any = { isActive: true };

    if (category) filter.category = category;
    if (priority) filter.priority = priority;
    if (search) {
      filter.$or = [
        { title: { $regex: String(search), $options: 'i' } },
        { code: { $regex: String(search), $options: 'i' } },
      ];
    }

    const sops = await SOPDefinition.find(filter).sort({ priority: -1, createdAt: -1 });
    res.json({ success: true, sops });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function getSOPById(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { sopId } = req.params;
    const sop = await SOPDefinition.findById(sopId);
    if (!sop) {
      res.status(404).json({ success: false, message: 'SOP definition not found.' });
      return;
    }

    res.json({ success: true, sop });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function createSOP(req: AuthRequest, res: Response): Promise<void> {
  try {
    const {
      code,
      title,
      description,
      category,
      priority,
      triggerType,
      scheduleConfig,
      applicableDepartments,
      applicableRoles,
      instructions,
      checklistItems,
      minPhotos,
      maxPhotos,
      aiVerificationEnabled,
      aiCriteria,
      timing,
      escalationRole,
    } = req.body;

    const existing = await SOPDefinition.findOne({ code: code?.toUpperCase() });
    if (existing) {
      res.status(400).json({ success: false, message: `SOP code '${code}' already exists.` });
      return;
    }

    const initialVersion = {
      version: '1.0.0',
      instructions: instructions || 'Follow checklist items diligently and provide clear visual evidence.',
      checklistItems: checklistItems || [],
      minPhotos: minPhotos ?? 1,
      maxPhotos: maxPhotos ?? 5,
      aiVerificationEnabled: aiVerificationEnabled ?? true,
      aiCriteria: aiCriteria || [],
      timing: {
        ackDeadlineMinutes: timing?.ackDeadlineMinutes ?? 10,
        completionDeadlineMinutes: timing?.completionDeadlineMinutes ?? 30,
      },
      escalationRole: escalationRole || 'STORE_MANAGER',
      publishedAt: new Date(),
      publishedBy: req.user?._id,
    };

    const newSOP = new SOPDefinition({
      organizationId: req.user?.organizationId,
      code: code.toUpperCase(),
      title,
      description,
      category,
      priority: priority || 'MEDIUM',
      triggerType: triggerType || 'FIXED_SCHEDULE',
      scheduleConfig,
      applicableDepartments: applicableDepartments || ['*'],
      applicableRoles: applicableRoles || ['EMPLOYEE'],
      currentVersion: '1.0.0',
      versions: [initialVersion],
    });

    await newSOP.save();

    await AuditLog.create({
      organizationId: req.user?.organizationId,
      actorId: req.user?._id,
      actorName: req.user?.fullName,
      actorRole: req.user?.role,
      action: 'SOP_CREATED',
      entityType: 'SOP_DEFINITION',
      entityId: newSOP._id,
      details: { code: newSOP.code, title: newSOP.title, version: '1.0.0' },
    });

    res.status(201).json({ success: true, sop: newSOP });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}
