import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import { verifyAccessToken } from '../utils/jwt';
import { prisma } from './prisma.service';
import { env } from '../config/env';

let io: Server;

// Track online users: userId → Set<socketId>
const onlineUsers = new Map<string, Set<string>>();

export function initSocket(httpServer: HttpServer): Server {
  io = new Server(httpServer, {
    cors: {
      origin: env.corsOrigins,
      credentials: true,
    },
  });

  // ── Authentication middleware ─────────────────────────────────────────────
  io.use((socket, next) => {
    const token = socket.handshake.auth.token as string | undefined;
    if (!token) return next(new Error('Authentication required'));

    try {
      const payload = verifyAccessToken(token);
      (socket as ExtendedSocket).user = payload;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  // ── Connection handler ────────────────────────────────────────────────────
  io.on('connection', async (rawSocket) => {
    const socket = rawSocket as ExtendedSocket;
    const user = socket.user;

    console.log(`[Socket] ${user.email} (${user.role}) connected: ${socket.id}`);

    // Track presence
    if (!onlineUsers.has(user.sub)) onlineUsers.set(user.sub, new Set());
    onlineUsers.get(user.sub)!.add(socket.id);

    // Mark user as online in DB
    await prisma.user.update({ where: { id: user.sub }, data: { isOnline: true } }).catch(() => {});

    // Join personal room for targeted notifications
    socket.join(`user:${user.sub}`);

    // Join global admin room
    if (user.role === 'ADMIN') {
      socket.join('global');
    }

    // ── Client joins a project room ────────────────────────────────────────
    socket.on('project:join', async (projectId: string) => {
      // Validate user has access to the project
      const hasAccess = await checkProjectAccess(user.sub, user.role, projectId);
      if (!hasAccess) {
        socket.emit('error', { message: 'Access denied to project' });
        return;
      }
      socket.join(`project:${projectId}`);
      console.log(`[Socket] ${user.email} joined project room: ${projectId}`);
    });

    socket.on('project:leave', (projectId: string) => {
      socket.leave(`project:${projectId}`);
    });

    // ── Disconnect ─────────────────────────────────────────────────────────
    socket.on('disconnect', async () => {
      const sockets = onlineUsers.get(user.sub);
      if (sockets) {
        sockets.delete(socket.id);
        if (sockets.size === 0) {
          onlineUsers.delete(user.sub);
          await prisma.user.update({ where: { id: user.sub }, data: { isOnline: false } }).catch(() => {});
        }
      }
      console.log(`[Socket] ${user.email} disconnected: ${socket.id}`);
    });
  });

  return io;
}

// ── Helpers ────────────────────────────────────────────────────────────────

interface ExtendedSocket extends Socket {
  user: {
    sub: string;
    email: string;
    role: string;
  };
}

async function checkProjectAccess(userId: string, role: string, projectId: string): Promise<boolean> {
  if (role === 'ADMIN') return true;
  if (role === 'PROJECT_MANAGER') {
    const project = await prisma.project.findFirst({ where: { id: projectId, createdById: userId } });
    return !!project;
  }
  // Developer: must have at least one task assigned in this project
  const task = await prisma.task.findFirst({ where: { projectId, assignedToId: userId } });
  return !!task;
}

/** Emit to all sockets in a project room */
export function emitToProject(projectId: string, event: string, data: unknown): void {
  if (!io) return;
  io.to(`project:${projectId}`).emit(event, data);
}

/** Emit to the global admin feed room */
export function emitGlobalFeed(event: string, data: unknown): void {
  if (!io) return;
  io.to('global').emit(event, data);
}

/** Emit directly to a specific user's room */
export function emitToUser(userId: string, event: string, data: unknown): void {
  if (!io) return;
  io.to(`user:${userId}`).emit(event, data);
}

/** Get total number of unique online users */
export function getOnlineCount(): number {
  return onlineUsers.size;
}
