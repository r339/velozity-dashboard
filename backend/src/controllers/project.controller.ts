import { Request, Response, NextFunction } from 'express';
import { body, param, validationResult } from 'express-validator';
import { prisma } from '../services/prisma.service';
import { ForbiddenError, NotFoundError, ValidationError } from '../utils/errors';
import { emitToProject, emitGlobalFeed } from '../services/socket.service';

export const createProjectValidation = [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('description').optional().trim(),
  body('clientId').notEmpty().withMessage('Client ID is required'),
];

export const updateProjectValidation = [
  param('id').notEmpty(),
  body('title').optional().trim().notEmpty().withMessage('Title cannot be empty'),
  body('description').optional().trim(),
];

function assertValidation(req: Request) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) throw new ValidationError(errors.array().map(e => e.msg).join(', '));
}

/** Build a WHERE clause that respects role-based visibility. */
function projectWhereClause(user: NonNullable<Request['user']>) {
  if (user.role === 'ADMIN') return {};
  if (user.role === 'PROJECT_MANAGER') return { createdById: user.sub };
  // Developers: projects that have at least one task assigned to them
  return { tasks: { some: { assignedToId: user.sub } } };
}

export async function listProjects(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = req.user!;
    const projects = await prisma.project.findMany({
      where: projectWhereClause(user),
      include: {
        client: { select: { id: true, name: true } },
        createdBy: { select: { id: true, name: true } },
        _count: { select: { tasks: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, data: projects });
  } catch (err) {
    next(err);
  }
}

export async function getProject(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = req.user!;
    const project = await prisma.project.findFirst({
      where: { id: req.params.id, ...projectWhereClause(user) },
      include: {
        client: true,
        createdBy: { select: { id: true, name: true, role: true } },
        tasks: {
          include: {
            assignedTo: { select: { id: true, name: true, role: true } },
            _count: { select: { activityLogs: true } },
          },
          orderBy: [{ priority: 'asc' }, { dueDate: 'asc' }],
        },
      },
    });
    if (!project) throw new NotFoundError('Project');
    res.json({ success: true, data: project });
  } catch (err) {
    next(err);
  }
}

export async function createProject(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    assertValidation(req);
    const user = req.user!;
    // Only Admin or PM can create – enforced by role middleware, but PM's project is always theirs
    const { title, description, clientId } = req.body as {
      title: string;
      description?: string;
      clientId: string;
    };

    const client = await prisma.client.findUnique({ where: { id: clientId } });
    if (!client) throw new NotFoundError('Client');

    const project = await prisma.project.create({
      data: {
        title,
        description,
        clientId,
        createdById: user.sub,
      },
      include: {
        client: { select: { id: true, name: true } },
        createdBy: { select: { id: true, name: true } },
      },
    });

    res.status(201).json({ success: true, data: project });
  } catch (err) {
    next(err);
  }
}

export async function updateProject(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    assertValidation(req);
    const user = req.user!;
    const project = await prisma.project.findUnique({ where: { id: req.params.id } });
    if (!project) throw new NotFoundError('Project');

    // PM can only update their own projects
    if (user.role === 'PROJECT_MANAGER' && project.createdById !== user.sub) {
      throw new ForbiddenError('You can only update projects you created');
    }

    const updated = await prisma.project.update({
      where: { id: req.params.id },
      data: {
        title: req.body.title,
        description: req.body.description,
      },
      include: {
        client: { select: { id: true, name: true } },
        createdBy: { select: { id: true, name: true } },
      },
    });

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

export async function deleteProject(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = req.user!;
    const project = await prisma.project.findUnique({ where: { id: req.params.id } });
    if (!project) throw new NotFoundError('Project');

    if (user.role === 'PROJECT_MANAGER' && project.createdById !== user.sub) {
      throw new ForbiddenError('You can only delete projects you created');
    }

    await prisma.project.delete({ where: { id: req.params.id } });
    res.json({ success: true, data: { message: 'Project deleted' } });
  } catch (err) {
    next(err);
  }
}
