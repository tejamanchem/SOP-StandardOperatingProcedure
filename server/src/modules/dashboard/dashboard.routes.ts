import { Router } from 'express';
import { getDashboardMetrics } from './dashboard.controller.js';
import { authenticate } from '../../middleware/auth.js';

const router = Router();

router.use(authenticate);
router.get('/metrics', getDashboardMetrics);

export default router;
