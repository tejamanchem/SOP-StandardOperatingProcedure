import { Router } from 'express';
import {
  getMyTasks,
  getStoreTasks,
  getTaskById,
  assignTask,
  acknowledgeTask,
  submitTask,
  uploadEvidencePhoto,
  uploadVoiceNote,
  addTaskComment,
  deleteTaskComment,
  reviewTask,
  reassignTask,
  manualApproveTask,
} from './tasks.controller.js';
import { authenticate, requirePermission, authorizeRoles } from '../../middleware/auth.js';
import { Permission } from '../../auth/permissions.js';
import { handlePhotoUpload, handleAudioUpload } from '../../middleware/upload.js';
import { UserRole } from '../../auth/roles.js';

const router = Router();

router.use(authenticate);

router.get('/my-tasks', getMyTasks);
router.get('/store-overview', getStoreTasks);
router.get('/:taskId', getTaskById);

// Task dispatch: Authorized roles (Super Admin, Store Manager, Floor Associate)
router.post(
  '/assign',
  authorizeRoles(
    UserRole.SUPER_ADMIN,
    UserRole.OWNER_COO,
    UserRole.REGIONAL_MANAGER,
    UserRole.STORE_MANAGER,
    UserRole.FLOOR_ASSOCIATE,
    UserRole.FLOOR_SUPERVISOR
  ),
  assignTask
);

// Floor staff execution
router.post('/:taskId/acknowledge', acknowledgeTask);
router.post('/:taskId/submit', submitTask);
router.post('/upload-photo', handlePhotoUpload, uploadEvidencePhoto);
router.post('/upload-voice', handleAudioUpload, uploadVoiceNote);
router.post('/:taskId/comments', addTaskComment);
router.delete('/:taskId/comments/:commentId', deleteTaskComment);

// Reviews & Manual Approval: EXCLUSIVELY Super Admin
router.post('/:taskId/review', requirePermission(Permission.APPROVE_SUBMISSION), reviewTask);
router.post('/:taskId/manual-approve', requirePermission(Permission.APPROVE_SUBMISSION), manualApproveTask);

// Reassign task: Authorized managers
router.post('/:taskId/reassign', requirePermission(Permission.REASSIGN_TASK), reassignTask);

export default router;
