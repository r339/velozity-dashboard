import { Request, Response, NextFunction } from 'express';
import { prisma } from '../services/prisma.service';
import { ForbiddenError } from '../utils/errors';
import { getOnlineCount } from '../services/socket.service';

export async function adminDashboard(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const [
      totalProjects,
      tasksByStatus,
      overdueCount,
      totalUsers,
    ] = await Promise.all([
      prisma.project.count(),
      prisma.task.groupBy({ by: ['status'], _count: { id: true } }),
      prisma.task.count({ where: { isOverdue: true } }),
      prisma.user.count(),
    ]);

    const onlineCount = getOnlineCount();

    res.json({
      success: true,
      data: {
        totalProjects,
        tasksByStatus: Object.fromEntries(tasksByStatus.map(t => [t.status, t._count.id])),
        overdueCount,
        totalUsers,
        activeUsersOnline: onlineCount,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function pmDashboard(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const pmId = req.user!.sub;
    const now = new Date();
    const weekEnd = new Date(now.getTime() + 7 * 86400000);

    const [projects, tasksByPriority, upcomingTasks] = await Promise.all([
      prisma.project.findMany({
        where: { createdById: pmId },
        include: {
          _count: { select: { tasks: true } },
          tasks: {
            select: { status: true },
          },
        },
      }),
      prisma.task.groupBy({
        by: ['priority'],
        where: { project: { createdById: pmId } },
        _count: { id: true },
      }),
      prisma.task.findMany({
        where: {
          project: { createdById: pmId },
          dueDate: { gte: now, lte: weekEnd },
          status: { notIn: ['DONE'] },
        },
        include: {
          project: { select: { id: true, title: true } },
          assignedTo: { select: { id: true, name: true } },
        },
        orderBy: { dueDate: 'asc' },
        take: 10,
      }),
    ]);

    const projectSummaries = projects.map(p => ({
      id: p.id,
      title: p.title,
      totalTasks: p._count.tasks,
      byStatus: Object.fromEntries(
        Object.values(['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE', 'OVERDUE']).map(s => [
          s,
          p.tasks.filter(t => t.status === s).length,
        ])
      ),
    }));

    res.json({
      success: true,
      data: {
        projectSummaries,
        tasksByPriority: Object.fromEntries(tasksByPriority.map(t => [t.priority, t._count.id])),
        upcomingTasks,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function developerDashboard(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const devId = req.user!.sub;

    const tasks = await prisma.task.findMany({
      where: { assignedToId: devId, status: { notIn: ['DONE'] } },
      include: {
        project: { select: { id: true, title: true } },
      },
      orderBy: [
        // CRITICAL first, then by due date ascending
        { priority: 'asc' },
        { dueDate: 'asc' },
      ],
    });

    const totalAssigned = await prisma.task.count({ where: { assignedToId: devId } });
    const completedTasks = await prisma.task.count({ where: { assignedToId: devId, status: 'DONE' } });

    res.json({
      success: true,
      data: {
        activeTasks: tasks,
        stats: {
          totalAssigned,
          completed: completedTasks,
          active: tasks.length,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getActivityFeed(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = req.user!;
    const { since, limit = '20' } = req.query as { since?: string; limit?: string };

    const take = Math.min(parseInt(limit, 10) || 20, 100);
    const sinceDate = since ? new Date(since) : undefined;

    let where: Record<string, unknown> = {};
    if (sinceDate) where['createdAt'] = { gt: sinceDate };

    if (user.role === 'PROJECT_MANAGER') {
      where['project'] = { createdById: user.sub };
    } else if (user.role === 'DEVELOPER') {
      where['task'] = { assignedToId: user.sub };
    }
    // ADMIN: no filter – sees everything

    const items = await prisma.activityFeedItem.findMany({
      where,
      include: {
        user: { select: { id: true, name: true } },
        task: { select: { id: true, title: true } },
        project: { select: { id: true, title: true } },
      },
      orderBy: { createdAt: 'desc' },
      take,
    });

    res.json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
}

export async function listClients(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const clients = await prisma.client.findMany({ orderBy: { name: 'asc' } });
    res.json({ success: true, data: clients });
  } catch (err) {
    next(err);
  }
}

export async function listUsers(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const users = await prisma.user.findMany({
      select: { id: true, name: true, email: true, role: true, isOnline: true, createdAt: true },
      orderBy: { name: 'asc' },
    });
    res.json({ success: true, data: users });
  } catch (err) {
    next(err);
  }
}
