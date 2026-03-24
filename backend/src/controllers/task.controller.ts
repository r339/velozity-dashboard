import { Request, Response, NextFunction } from 'express';
import { body, param, query, validationResult } from 'express-validator';
import { TaskStatus, TaskPriority } from '@prisma/client';
import { prisma } from '../services/prisma.service';
import { ForbiddenError, NotFoundError, ValidationError } from '../utils/errors';
import { emitToProject, emitGlobalFeed } from '../services/socket.service';
import { createNotification } from './notification.controller';

function assertValidation(req: Request) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) throw new ValidationError(errors.array().map(e => e.msg).join(', '));
}

export const createTaskValidation = [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('description').optional().trim(),
  body('assignedToId').optional().isUUID(),
  body('status').optional().isIn(Object.values(TaskStatus)),
  body('priority').optional().isIn(Object.values(TaskPriority)),
  body('dueDate').optional().isISO8601().toDate(),
];

export const updateTaskValidation = [
  param('id').isUUID(),
  body('title').optional().trim().notEmpty(),
  body('status').optional().isIn(Object.values(TaskStatus)),
  body('priority').optional().isIn(Object.values(TaskPriority)),
  body('assignedToId').optional().isUUID(),
  body('dueDate').optional().isISO8601().toDate(),
];

async function assertProjectAccess(projectId: string, user: NonNullable<Request['user']>) {
  const project = await prisma.project.findUnique({ where: { id: projectId } });
  if (!project) throw new NotFoundError('Project');
  if (user.role === 'PROJECT_MANAGER' && project.createdById !== user.sub) {
    throw new ForbiddenError('You can only manage tasks in your own projects');
  }
  return project;
}

async function assertTaskAccess(taskId: string, user: NonNullable<Request['user']>) {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: { project: true },
  });
  if (!task) throw new NotFoundError('Task');

  if (user.role === 'PROJECT_MANAGER' && task.project.createdById !== user.sub) {
    throw new ForbiddenError('You can only manage tasks in your own projects');
  }
  if (user.role === 'DEVELOPER' && task.assignedToId !== user.sub) {
    throw new ForbiddenError('You can only view tasks assigned to you');
  }
  return task;
}

export async function listTasks(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = req.user!;
    const { projectId, status, priority, dueDateFrom, dueDateTo } = req.query as Record<string, string | undefined>;

    // Build where clause respecting role permissions
    const where: Record<string, unknown> = {};

    if (projectId) {
      if (user.role === 'PROJECT_MANAGER') {
        const proj = await prisma.project.findFirst({
          where: { id: projectId, createdById: user.sub },
        });
        if (!proj) throw new ForbiddenError('Access denied to this project');
      }
      where['projectId'] = projectId;
    }

    if (user.role === 'DEVELOPER') where['assignedToId'] = user.sub;
    if (user.role === 'PROJECT_MANAGER' && !projectId) {
      where['project'] = { createdById: user.sub };
    }

    if (status) where['status'] = status;
    if (priority) where['priority'] = priority;
    if (dueDateFrom || dueDateTo) {
      where['dueDate'] = {
        ...(dueDateFrom && { gte: new Date(dueDateFrom) }),
        ...(dueDateTo && { lte: new Date(dueDateTo) }),
      };
    }

    const tasks = await prisma.task.findMany({
      where,
      include: {
        assignedTo: { select: { id: true, name: true } },
        project: { select: { id: true, title: true } },
        _count: { select: { activityLogs: true } },
      },
      orderBy: [{ priority: 'asc' }, { dueDate: 'asc' }],
    });

    res.json({ success: true, data: tasks });
  } catch (err) {
    next(err);
  }
}

export async function getTask(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const task = await assertTaskAccess(req.params.id, req.user!);
    const full = await prisma.task.findUnique({
      where: { id: req.params.id },
      include: {
        assignedTo: { select: { id: true, name: true } },
        project: { select: { id: true, title: true, createdById: true } },
        activityLogs: {
          include: { user: { select: { id: true, name: true } } },
          orderBy: { changedAt: 'desc' },
        },
      },
    });
    res.json({ success: true, data: full });
  } catch (err) {
    next(err);
  }
}

export async function createTask(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    assertValidation(req);
    const { projectId } = req.params;
    await assertProjectAccess(projectId, req.user!);

    const { title, description, assignedToId, status, priority, dueDate } = req.body as {
      title: string;
      description?: string;
      assignedToId?: string;
      status?: TaskStatus;
      priority?: TaskPriority;
      dueDate?: Date;
    };

    const task = await prisma.task.create({
      data: { title, description, projectId, assignedToId, status, priority, dueDate },
      include: { assignedTo: { select: { id: true, name: true } } },
    });

    // Log creation in activity feed
    const user = req.user!;
    const description2 = `${user.email} created task "${title}"`;
    await prisma.activityFeedItem.create({
      data: {
        projectId,
        userId: user.sub,
        taskId: task.id,
        action: 'TASK_CREATED',
        description: description2,
      },
    });

    // Notify assigned developer
    if (assignedToId && assignedToId !== user.sub) {
      await createNotification(assignedToId, task.id, `You were assigned to "${title}"`);
    }

    emitToProject(projectId, 'task:created', task);

    res.status(201).json({ success: true, data: task });
  } catch (err) {
    next(err);
  }
}

export async function updateTask(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    assertValidation(req);
    const user = req.user!;
    const existing = await assertTaskAccess(req.params.id, user);

    const { title, description, status, priority, assignedToId, dueDate } = req.body as {
      title?: string;
      description?: string;
      status?: TaskStatus;
      priority?: TaskPriority;
      assignedToId?: string;
      dueDate?: Date;
    };

    // If status is changing, record it in the activity log
    if (status && status !== existing.status) {
      await prisma.activityLog.create({
        data: {
          taskId: existing.id,
          userId: user.sub,
          fromStatus: existing.status,
          toStatus: status,
        },
      });

      // Build feed description
      const actor = await prisma.user.findUnique({ where: { id: user.sub }, select: { name: true } });
      const feedDesc = `${actor?.name ?? user.email} moved Task #${existing.id.slice(0, 6)} from ${existing.status.replace('_', ' ')} → ${status.replace('_', ' ')}`;

      const feedItem = await prisma.activityFeedItem.create({
        data: {
          projectId: existing.projectId,
          userId: user.sub,
          taskId: existing.id,
          action: 'STATUS_CHANGE',
          description: feedDesc,
        },
        include: { user: { select: { id: true, name: true } } },
      });

      // Real-time broadcast to project room and global admin feed
      emitToProject(existing.projectId, 'activity:new', feedItem);
      emitGlobalFeed('activity:new', feedItem);

      // Notify PM when task moved to IN_REVIEW
      if (status === 'IN_REVIEW') {
        const project = await prisma.project.findUnique({ where: { id: existing.projectId } });
        if (project && project.createdById !== user.sub) {
          await createNotification(
            project.createdById,
            existing.id,
            `Task "${existing.title}" has been moved to In Review`
          );
        }
      }

      // Notify assigned developer when newly assigned
      if (assignedToId && assignedToId !== existing.assignedToId && assignedToId !== user.sub) {
        await createNotification(assignedToId, existing.id, `You were assigned to "${existing.title}"`);
      }
    }

    const updated = await prisma.task.update({
      where: { id: req.params.id },
      data: {
        ...(title && { title }),
        ...(description !== undefined && { description }),
        ...(status && { status, isOverdue: status === 'OVERDUE' }),
        ...(priority && { priority }),
        ...(assignedToId !== undefined && { assignedToId }),
        ...(dueDate !== undefined && { dueDate }),
      },
      include: {
        assignedTo: { select: { id: true, name: true } },
        project: { select: { id: true, title: true } },
      },
    });

    emitToProject(updated.projectId, 'task:updated', updated);

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

export async function deleteTask(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = req.user!;
    if (user.role === 'DEVELOPER') throw new ForbiddenError('Developers cannot delete tasks');
    const task = await assertTaskAccess(req.params.id, user);
    await prisma.task.delete({ where: { id: req.params.id } });
    emitToProject(task.projectId, 'task:deleted', { id: req.params.id });
    res.json({ success: true, data: { message: 'Task deleted' } });
  } catch (err) {
    next(err);
  }
}

export async function getTaskActivity(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await assertTaskAccess(req.params.id, req.user!);
    const logs = await prisma.activityLog.findMany({
      where: { taskId: req.params.id },
      include: { user: { select: { id: true, name: true } } },
      orderBy: { changedAt: 'desc' },
    });
    res.json({ success: true, data: logs });
  } catch (err) {
    next(err);
  }
}
