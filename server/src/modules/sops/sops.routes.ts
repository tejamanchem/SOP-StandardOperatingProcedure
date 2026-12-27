import { Router } from 'express';
import { listSOPs, getSOPById, createSOP } from './sops.controller.js';
import { authenticate, authorizeRoles } from '../../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/', listSOPs);
router.get('/:sopId', getSOPById);
// Only Super Admin and Owner/COO can create and author new SOP definitions
router.post('/', authorizeRoles('SUPER_ADMIN', 'OWNER_COO'), createSOP);

export default router;
