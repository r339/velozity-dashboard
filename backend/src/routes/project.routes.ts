import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/role.middleware';
import {
  listProjects,
  getProject,
  createProject,
  createProjectValidation,
  updateProject,
  updateProjectValidation,
  deleteProject,
} from '../controllers/project.controller';
import {
  createTask,
  createTaskValidation,
} from '../controllers/task.controller';

const router = Router();

// All project routes require authentication
router.use(authenticate);

router.get('/', listProjects);
router.get('/:id', getProject);

router.post(
  '/',
  requireRole('ADMIN', 'PROJECT_MANAGER'),
  createProjectValidation,
  createProject
);

router.patch(
  '/:id',
  requireRole('ADMIN', 'PROJECT_MANAGER'),
  updateProjectValidation,
  updateProject
);

router.delete(
  '/:id',
  requireRole('ADMIN', 'PROJECT_MANAGER'),
  deleteProject
);

// Nested task creation: POST /projects/:projectId/tasks
router.post(
  '/:projectId/tasks',
  requireRole('ADMIN', 'PROJECT_MANAGER'),
  createTaskValidation,
  createTask
);

export default router;
