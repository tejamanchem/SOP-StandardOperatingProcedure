import { Router } from 'express';
import {
  listSchedules,
  createSchedule,
  updateSchedule,
  toggleSchedule,
  deleteSchedule,
  runScheduleNow,
} from './schedules.controller.js';
import { authenticate, authorizeRoles } from '../../middleware/auth.js';
import { UserRole } from '../../auth/roles.js';

const router = Router();

router.use(authenticate);
router.use(
  authorizeRoles(
    UserRole.SUPER_ADMIN,
    UserRole.OWNER_COO,
    UserRole.REGIONAL_MANAGER,
    UserRole.STORE_MANAGER
  )
);

router.get('/', listSchedules);
router.post('/', createSchedule);
router.put('/:id', updateSchedule);
router.patch('/:id/toggle', toggleSchedule);
router.delete('/:id', deleteSchedule);
router.post('/:id/run-now', runScheduleNow);

export default router;
