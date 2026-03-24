import { Request, Response, NextFunction } from 'express';
import { prisma } from '../services/prisma.service';
import { NotFoundError } from '../utils/errors';
import { emitToUser } from '../services/socket.service';

/** Internal helper used by task controller and scheduler */
export async function createNotification(userId: string, taskId: string | null, message: string) {
  const notification = await prisma.notification.create({
    data: { userId, taskId: taskId ?? undefined, message },
  });

  const count = await prisma.notification.count({ where: { userId, isRead: false } });
  // Push real-time update to the specific user's socket room
  emitToUser(userId, 'notification:new', { notification, unreadCount: count });

  return notification;
}

export async function listNotifications(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.sub;
    const notifications = await prisma.notification.findMany({
      where: { userId },
      include: { task: { select: { id: true, title: true } } },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    const unreadCount = notifications.filter(n => !n.isRead).length;
    res.json({ success: true, data: { notifications, unreadCount } });
  } catch (err) {
    next(err);
  }
}

export async function markRead(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.sub;
    const { id } = req.params;

    const n = await prisma.notification.findFirst({ where: { id, userId } });
    if (!n) throw new NotFoundError('Notification');

    await prisma.notification.update({ where: { id }, data: { isRead: true } });

    const unreadCount = await prisma.notification.count({ where: { userId, isRead: false } });
    emitToUser(userId, 'notification:count', { unreadCount });

    res.json({ success: true, data: { message: 'Marked as read', unreadCount } });
  } catch (err) {
    next(err);
  }
}

export async function markAllRead(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.sub;
    await prisma.notification.updateMany({ where: { userId, isRead: false }, data: { isRead: true } });
    emitToUser(userId, 'notification:count', { unreadCount: 0 });
    res.json({ success: true, data: { message: 'All notifications marked as read', unreadCount: 0 } });
  } catch (err) {
    next(err);
  }
}
