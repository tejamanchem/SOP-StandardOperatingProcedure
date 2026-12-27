import { Response } from 'express';
import { Store } from '../../models/Store.js';
import { Department } from '../../models/Department.js';
import { User } from '../../models/User.js';
import { AuthRequest } from '../../middleware/auth.js';
import { UserRole } from '../../auth/roles.js';

export async function listStores(req: AuthRequest, res: Response): Promise<void> {
  try {
    const filter: any = { isActive: true };
    if (
      req.user?.storeId &&
      [UserRole.STORE_MANAGER, UserRole.FLOOR_ASSOCIATE, UserRole.FLOOR_SUPERVISOR, UserRole.EMPLOYEE].includes(
        req.user.role as any
      )
    ) {
      filter._id = req.user.storeId;
    }

    const stores = await Store.find(filter);
    res.json({ success: true, stores });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function getStoreDetails(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { storeId } = req.params;

    // Scope check: Store Managers and floor staff cannot inspect other stores
    if (
      req.user?.storeId &&
      [UserRole.STORE_MANAGER, UserRole.FLOOR_ASSOCIATE, UserRole.FLOOR_SUPERVISOR, UserRole.EMPLOYEE].includes(
        req.user.role as any
      ) &&
      req.user.storeId.toString() !== storeId
    ) {
      res.status(403).json({ success: false, message: 'You are not authorized to view this store.' });
      return;
    }

    const store = await Store.findById(storeId);
    if (!store) {
      res.status(404).json({ success: false, message: 'Store not found' });
      return;
    }

    const departments = await Department.find({ storeId, isActive: true }).populate('supervisorId', 'fullName email');
    const staff = await User.find({ storeId, isActive: true }).select('fullName employeeId role departmentId currentShift email');

    res.json({
      success: true,
      store,
      departments,
      staffCount: staff.length,
      staff,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function listDepartments(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { storeId } = req.params;

    // Scope check
    if (
      req.user?.storeId &&
      [UserRole.STORE_MANAGER, UserRole.FLOOR_ASSOCIATE, UserRole.FLOOR_SUPERVISOR, UserRole.EMPLOYEE].includes(
        req.user.role as any
      ) &&
      req.user.storeId.toString() !== storeId
    ) {
      res.status(403).json({ success: false, message: 'You are not authorized to view departments for this store.' });
      return;
    }

    const departments = await Department.find({ storeId, isActive: true }).populate('supervisorId', 'fullName email');
    res.json({ success: true, departments });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export async function listStoreStaff(req: AuthRequest, res: Response): Promise<void> {
  try {
    const filter: any = { isActive: true };

    const userRole = req.user?.role;

    if (userRole === UserRole.SUPER_ADMIN || userRole === UserRole.OWNER_COO || userRole === UserRole.REGIONAL_MANAGER) {
      // Super Admin: Can assign to Store Managers, Floor Associates, and Employees across all stores
      // CRITICAL RESTRICTION: Exclude Super Admin accounts
      filter.role = { $nin: [UserRole.SUPER_ADMIN, UserRole.OWNER_COO] };
      if (req.query.storeId) {
        filter.storeId = req.query.storeId;
      }
    } else if (userRole === UserRole.STORE_MANAGER) {
      // Store Manager: Can only assign within their assigned store to Floor Associates and Employees
      // Cannot assign to Super Admins or other Store Managers
      filter.storeId = req.user?.storeId;
      filter.role = {
        $in: [UserRole.FLOOR_ASSOCIATE, UserRole.FLOOR_SUPERVISOR, UserRole.EMPLOYEE],
      };
    } else if (userRole === UserRole.FLOOR_ASSOCIATE || userRole === UserRole.FLOOR_SUPERVISOR) {
      // Floor Associate: Can only assign to Employees in their department/store
      filter.storeId = req.user?.storeId;
      if (req.user?.departmentId) {
        filter.departmentId = req.user.departmentId;
      }
      filter.role = UserRole.EMPLOYEE;
    } else {
      // Employees cannot dispatch tasks to anyone
      res.json({ success: true, staff: [] });
      return;
    }

    const staff = await User.find(filter)
      .select('fullName employeeId role departmentId storeId email phone currentShift')
      .populate('departmentId', 'name code floorNumber')
      .populate('storeId', 'name storeCode');

    res.json({ success: true, staff });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}
