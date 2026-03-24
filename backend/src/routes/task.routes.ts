import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/role.middleware';
import {
  listTasks,
  getTask,
  updateTask,
  updateTaskValidation,
  deleteTask,
  getTaskActivity,
} from '../controllers/task.controller';

const router = Router();

router.use(authenticate);

// Developers can list/view their own tasks; PMs/Admins see per their scope
router.get('/', listTasks);
router.get('/:id', getTask);
router.get('/:id/activity', getTaskActivity);

// Developers can update status; PMs/Admins can update everything
router.patch('/:id', updateTaskValidation, updateTask);

// Only Admin and PM can delete tasks
router.delete('/:id', requireRole('ADMIN', 'PROJECT_MANAGER'), deleteTask);

export default router;
