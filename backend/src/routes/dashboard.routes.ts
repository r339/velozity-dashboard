import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/role.middleware';
import {
  adminDashboard,
  pmDashboard,
  developerDashboard,
  getActivityFeed,
  listClients,
  listUsers,
} from '../controllers/dashboard.controller';

const router = Router();

router.use(authenticate);

router.get('/admin', requireRole('ADMIN'), adminDashboard);
router.get('/pm', requireRole('ADMIN', 'PROJECT_MANAGER'), pmDashboard);
router.get('/developer', requireRole('ADMIN', 'DEVELOPER'), developerDashboard);

// Activity feed – each role sees their own filtered view
router.get('/activity', getActivityFeed);

// Reference data
router.get('/clients', requireRole('ADMIN', 'PROJECT_MANAGER'), listClients);
router.get('/users', requireRole('ADMIN', 'PROJECT_MANAGER'), listUsers);

export default router;
