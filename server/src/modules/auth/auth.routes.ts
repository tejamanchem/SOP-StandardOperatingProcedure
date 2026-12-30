import { Router } from 'express';
import {
  login,
  getMe,
  clockIn,
  clockOut,
  getDemoAccounts,
  updateProfile,
  uploadAvatar,
  listUsers,
  createUser,
  updateUserRoleAndScope,
  toggleUserStatus,
} from './auth.controller.js';
import { authenticate, requirePermission } from '../../middleware/auth.js';
import { handleAvatarUpload } from '../../middleware/upload.js';
import { Permission } from '../../auth/permissions.js';

const router = Router();

router.post('/login', login);
router.get('/demo-accounts', getDemoAccounts);
router.get('/me', authenticate, getMe);
router.put('/profile', authenticate, updateProfile);
router.post('/avatar', authenticate, handleAvatarUpload, uploadAvatar);
router.post('/shift/clock-in', authenticate, clockIn);
router.post('/shift/clock-out', authenticate, clockOut);

// User and Role Management (Super Admin Exclusive)
router.get('/users', authenticate, requirePermission(Permission.MANAGE_USERS), listUsers);
router.post('/users', authenticate, requirePermission(Permission.MANAGE_USERS), createUser);
router.patch('/users/:userId/role', authenticate, requirePermission(Permission.MANAGE_ROLES), updateUserRoleAndScope);
router.patch('/users/:userId/status', authenticate, requirePermission(Permission.MANAGE_USERS), toggleUserStatus);

export default router;
