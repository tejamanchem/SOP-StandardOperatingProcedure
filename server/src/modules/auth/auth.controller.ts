import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { User } from '../../models/User.js';
import { AuditLog } from '../../models/AuditLog.js';
import { AuthRequest } from '../../middleware/auth.js';
import { persistUploadedFile } from '../../middleware/upload.js';
import { UserRole } from '../../auth/roles.js';

function signToken(userId: string): string {
  const secret = process.env.JWT_SECRET || 'avani_super_secure_jwt_secret_key_2026_dev';
  return jwt.sign({ userId }, secret, { expiresIn: '7d' });
}

export async function login(req: Request, res: Response): Promise<void> {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ success: false, message: 'Email and password are required.' });
      return;
    }

    const user = await User.findOne({ email: email.toLowerCase() })
      .populate('storeId', 'name storeCode operatingHours')
      .populate('departmentId', 'name code floorNumber');

    if (!user) {
      res.status(401).json({ success: false, message: 'No account found with this email address.' });
      return;
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      res.status(401).json({ success: false, message: 'Incorrect password. Please check your password and try again.' });
      return;
    }

    const token = signToken(user._id.toString());
    res.json({
      success: true,
      token,
      user: {
        id: user._id,
        fullName: user.fullName,
        employeeId: user.employeeId,
        email: user.email,
        phone: user.phone || '',
        avatarUrl: user.avatarUrl || '',
        jobTitle: user.jobTitle || '',
        role: user.role,
        store: user.storeId,
        department: user.departmentId,
        currentShift: user.currentShift,
        notificationPreferences: user.notificationPreferences,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function getMe(req: AuthRequest, res: Response): Promise<void> {
  try {
    const user = await User.findById(req.user?._id)
      .populate('storeId', 'name storeCode operatingHours')
      .populate('departmentId', 'name code floorNumber');

    if (!user) {
      res.status(404).json({ success: false, message: 'User not found.' });
      return;
    }

    res.json({
      success: true,
      user: {
        id: user._id,
        fullName: user.fullName,
        employeeId: user.employeeId,
        email: user.email,
        phone: user.phone || '',
        avatarUrl: user.avatarUrl || '',
        jobTitle: user.jobTitle || '',
        role: user.role,
        store: user.storeId,
        department: user.departmentId,
        currentShift: user.currentShift,
        notificationPreferences: user.notificationPreferences,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function updateProfile(req: AuthRequest, res: Response): Promise<void> {
  try {
    // SECURITY POLICY: Access-control fields cannot be altered via self-profile endpoint
    if (req.body.role || req.body.storeId || req.body.departmentId || req.body.organizationId) {
      res.status(403).json({
        success: false,
        message: 'Security violation: Access-control fields (role, store, department) cannot be modified via profile update.',
      });
      return;
    }

    const user = await User.findById(req.user?._id)
      .populate('storeId', 'name storeCode operatingHours')
      .populate('departmentId', 'name code floorNumber');

    if (!user) {
      res.status(404).json({ success: false, message: 'User not found.' });
      return;
    }

    const { fullName, email, phone, jobTitle, avatarUrl, notificationPreferences } = req.body;

    if (fullName !== undefined) {
      const trimmed = fullName.trim();
      if (!trimmed) {
        res.status(400).json({ success: false, message: 'Full name cannot be empty.' });
        return;
      }
      user.fullName = trimmed;
    }

    if (email !== undefined) {
      const emailTrimmed = email.trim().toLowerCase();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(emailTrimmed)) {
        res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
        return;
      }

      if (emailTrimmed !== user.email) {
        const existing = await User.findOne({ email: emailTrimmed, _id: { $ne: user._id } });
        if (existing) {
          res.status(400).json({ success: false, message: 'This email is already in use by another account.' });
          return;
        }
        user.email = emailTrimmed;
      }
    }

    if (phone !== undefined) {
      user.phone = phone.trim();
    }

    if (jobTitle !== undefined) {
      user.jobTitle = jobTitle.trim();
    }

    if (avatarUrl !== undefined) {
      user.avatarUrl = avatarUrl.trim();
    }

    if (notificationPreferences && typeof notificationPreferences === 'object') {
      user.notificationPreferences = {
        ...user.notificationPreferences,
        ...notificationPreferences,
      };
    }

    await user.save();

    res.json({
      success: true,
      message: 'Profile updated successfully.',
      user: {
        id: user._id,
        fullName: user.fullName,
        employeeId: user.employeeId,
        email: user.email,
        phone: user.phone || '',
        avatarUrl: user.avatarUrl || '',
        jobTitle: user.jobTitle || '',
        role: user.role,
        store: user.storeId,
        department: user.departmentId,
        currentShift: user.currentShift,
        notificationPreferences: user.notificationPreferences,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function uploadAvatar(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.file) {
      res.status(400).json({ success: false, message: 'No image file uploaded.' });
      return;
    }

    const saved = await persistUploadedFile(req.file, req.user?._id);
    const user = await User.findById(req.user?._id);
    if (user) {
      user.avatarUrl = saved.fileUrl;
      await user.save();
    }

    res.json({
      success: true,
      avatarUrl: saved.fileUrl,
      message: 'Profile photograph uploaded successfully.',
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function clockIn(req: AuthRequest, res: Response): Promise<void> {
  try {
    const user = await User.findById(req.user?._id);
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found.' });
      return;
    }

    user.currentShift = {
      isClockedIn: true,
      clockInTime: new Date(),
    };
    await user.save();

    res.json({ success: true, message: 'Shift clocked in successfully.', currentShift: user.currentShift });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function clockOut(req: AuthRequest, res: Response): Promise<void> {
  try {
    const user = await User.findById(req.user?._id);
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found.' });
      return;
    }

    user.currentShift = {
      isClockedIn: false,
      clockInTime: user.currentShift?.clockInTime,
      clockOutTime: new Date(),
    };
    await user.save();

    res.json({ success: true, message: 'Shift clocked out successfully.', currentShift: user.currentShift });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

// Quick demo switcher: Lists available seed personas and gives a 1-click token
export async function getDemoAccounts(_req: Request, res: Response): Promise<void> {
  try {
    const users = await User.find({ isActive: true })
      .select('fullName role employeeId email')
      .populate('storeId', 'name storeCode')
      .populate('departmentId', 'name code');

    res.json({ success: true, accounts: users });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

// -------------------------------------------------------------
// USER MANAGEMENT & ROLE ASSIGNMENT (Super Admin exclusive)
// -------------------------------------------------------------

export async function listUsers(req: AuthRequest, res: Response): Promise<void> {
  try {
    const users = await User.find({})
      .select('-passwordHash')
      .populate('storeId', 'name storeCode')
      .populate('departmentId', 'name code floorNumber')
      .sort({ createdAt: -1 });

    res.json({ success: true, users });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function createUser(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { fullName, email, password, role, employeeId, storeId, departmentId, phone, jobTitle } = req.body;

    if (!fullName || !email || !password || !role || !employeeId) {
      res.status(400).json({ success: false, message: 'Missing required user creation fields.' });
      return;
    }

    if (!Object.values(UserRole).includes(role)) {
      res.status(400).json({ success: false, message: 'Invalid role specified.' });
      return;
    }

    const existingEmail = await User.findOne({ email: email.toLowerCase() });
    if (existingEmail) {
      res.status(400).json({ success: false, message: 'Email already exists.' });
      return;
    }

    const existingEmp = await User.findOne({ employeeId: employeeId.toUpperCase() });
    if (existingEmp) {
      res.status(400).json({ success: false, message: 'Employee ID already exists.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const newUser = new User({
      organizationId: req.user?.organizationId,
      fullName: fullName.trim(),
      email: email.toLowerCase().trim(),
      employeeId: employeeId.toUpperCase().trim(),
      passwordHash,
      role,
      storeId: storeId || undefined,
      departmentId: departmentId || undefined,
      phone: phone || '',
      jobTitle: jobTitle || '',
      isActive: true,
    });

    await newUser.save();

    await AuditLog.create({
      organizationId: newUser.organizationId,
      storeId: newUser.storeId,
      actorId: req.user?._id,
      actorName: req.user?.fullName,
      actorRole: req.user?.role,
      action: 'USER_CREATED',
      entityType: 'USER',
      entityId: newUser._id,
      details: {
        createdUser: newUser.fullName,
        assignedRole: role,
        scope: { storeId: newUser.storeId, departmentId: newUser.departmentId },
      },
    });

    res.status(201).json({
      success: true,
      message: 'User created successfully.',
      user: {
        id: newUser._id,
        fullName: newUser.fullName,
        email: newUser.email,
        employeeId: newUser.employeeId,
        role: newUser.role,
        store: newUser.storeId,
        department: newUser.departmentId,
        isActive: newUser.isActive,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function updateUserRoleAndScope(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { userId } = req.params;
    const { newRole, newStoreId, newDepartmentId } = req.body;

    if (!newRole || !Object.values(UserRole).includes(newRole)) {
      res.status(400).json({ success: false, message: 'A valid role is required.' });
      return;
    }

    const targetUser = await User.findById(userId);
    if (!targetUser) {
      res.status(404).json({ success: false, message: 'Target user not found.' });
      return;
    }

    const previousRole = targetUser.role;
    const previousScope = {
      storeId: targetUser.storeId?.toString() || null,
      departmentId: targetUser.departmentId?.toString() || null,
    };

    targetUser.role = newRole;
    if (newStoreId !== undefined) {
      targetUser.storeId = newStoreId || undefined;
    }
    if (newDepartmentId !== undefined) {
      targetUser.departmentId = newDepartmentId || undefined;
    }

    await targetUser.save();

    // Mandatory Audit Record for Role and Scope changes
    await AuditLog.create({
      organizationId: targetUser.organizationId,
      storeId: targetUser.storeId,
      actorId: req.user?._id,
      actorName: req.user?.fullName,
      actorRole: req.user?.role,
      action: 'USER_ROLE_AND_SCOPE_UPDATED',
      entityType: 'USER',
      entityId: targetUser._id,
      details: {
        targetUser: targetUser.fullName,
        previousRole,
        newRole,
        previousScope,
        newScope: {
          storeId: targetUser.storeId?.toString() || null,
          departmentId: targetUser.departmentId?.toString() || null,
        },
        timestamp: new Date(),
      },
    });

    res.json({
      success: true,
      message: `Role and scope updated for ${targetUser.fullName}.`,
      user: {
        id: targetUser._id,
        fullName: targetUser.fullName,
        role: targetUser.role,
        store: targetUser.storeId,
        department: targetUser.departmentId,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function toggleUserStatus(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { userId } = req.params;
    const targetUser = await User.findById(userId);
    if (!targetUser) {
      res.status(404).json({ success: false, message: 'User not found.' });
      return;
    }

    targetUser.isActive = !targetUser.isActive;
    await targetUser.save();

    await AuditLog.create({
      organizationId: targetUser.organizationId,
      storeId: targetUser.storeId,
      actorId: req.user?._id,
      actorName: req.user?.fullName,
      actorRole: req.user?.role,
      action: targetUser.isActive ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
      entityType: 'USER',
      entityId: targetUser._id,
      details: {
        targetUser: targetUser.fullName,
        newActiveStatus: targetUser.isActive,
      },
    });

    res.json({
      success: true,
      message: `User ${targetUser.fullName} is now ${targetUser.isActive ? 'active' : 'deactivated'}.`,
      isActive: targetUser.isActive,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

