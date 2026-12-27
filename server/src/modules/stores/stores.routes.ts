import { Router } from 'express';
import { listStores, getStoreDetails, listDepartments, listStoreStaff } from './stores.controller.js';
import { authenticate } from '../../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/', listStores);
router.get('/staff/assignable', listStoreStaff);
router.get('/:storeId', getStoreDetails);
router.get('/:storeId/departments', listDepartments);
router.get('/:storeId/staff', listStoreStaff);

export default router;
