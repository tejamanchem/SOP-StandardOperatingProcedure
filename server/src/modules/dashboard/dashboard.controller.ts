import { Response } from 'express';
import { SOPInstance } from '../../models/SOPInstance.js';
import { Department } from '../../models/Department.js';
import { AuditLog } from '../../models/AuditLog.js';
import { AuthRequest } from '../../middleware/auth.js';
import { accessControl } from '../../auth/access-control.js';

export async function getDashboardMetrics(req: AuthRequest, res: Response): Promise<void> {
  try {
    const filter = accessControl.buildTaskScopeFilter(req.user!, {});

    const totalTasks = await SOPInstance.countDocuments(filter);
    const approvedTasks = await SOPInstance.countDocuments({ ...filter, status: 'APPROVED' });
    const overdueTasks = await SOPInstance.countDocuments({ ...filter, isOverdue: true });
    const pendingReview = await SOPInstance.countDocuments({ ...filter, status: { $in: ['SUBMITTED', 'HUMAN_REVIEW'] } });
    const inProgress = await SOPInstance.countDocuments({ ...filter, status: { $in: ['ASSIGNED', 'ACKNOWLEDGED', 'IN_PROGRESS'] } });

    const complianceRate = totalTasks > 0 ? Math.round((approvedTasks / totalTasks) * 100) : 100;

    // Department breakdown
    const deptQuery: any = filter.storeId ? { storeId: filter.storeId } : {};
    if (filter.departmentId) {
      deptQuery._id = filter.departmentId;
    }
    const departments = await Department.find(deptQuery);
    const departmentStats = await Promise.all(
      departments.map(async (dept) => {
        const deptTotal = await SOPInstance.countDocuments({ ...filter, departmentId: dept._id });
        const deptApproved = await SOPInstance.countDocuments({ ...filter, departmentId: dept._id, status: 'APPROVED' });
        const deptOverdue = await SOPInstance.countDocuments({ ...filter, departmentId: dept._id, isOverdue: true });
        return {
          id: dept._id,
          name: dept.name,
          code: dept.code,
          total: deptTotal,
          approved: deptApproved,
          overdue: deptOverdue,
          complianceRate: deptTotal > 0 ? Math.round((deptApproved / deptTotal) * 100) : 100,
        };
      })
    );

    // Recent audit events
    const auditQuery = filter.storeId ? { storeId: filter.storeId } : {};
    const recentAudit = await AuditLog.find(auditQuery)
      .sort({ createdAt: -1 })
      .limit(8);

    res.json({
      success: true,
      metrics: {
        totalTasks,
        approvedTasks,
        overdueTasks,
        pendingReview,
        inProgress,
        complianceRate,
      },
      departmentStats,
      recentAudit,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
}
