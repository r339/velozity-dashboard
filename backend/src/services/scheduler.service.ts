import cron from 'node-cron';
import { TaskStatus } from '@prisma/client';
import { prisma } from './prisma.service';

/**
 * Background scheduler using node-cron.
 *
 * Chosen over Bull queue because:
 * - No additional Redis dependency required
 * - Single-server deployment is the expected use case for this agency tool
 * - node-cron is sufficient for low-frequency scheduled checks
 * - Bull would be preferred in a distributed / multi-instance deployment
 */

export function startScheduler(): void {
  // ── Overdue task detection ─────────────────────────────────────────────
  // Runs every minute. Flags tasks whose dueDate has passed and are not yet
  // DONE or already OVERDUE.
  // Per requirements: "must happen via a scheduled background job, not on page load"
  cron.schedule('* * * * *', async () => {
    try {
      const now = new Date();

      const result = await prisma.task.updateMany({
        where: {
          dueDate: { lt: now },
          status: { notIn: [TaskStatus.DONE, TaskStatus.OVERDUE] },
          isOverdue: false,
        },
        data: {
          isOverdue: true,
          status: TaskStatus.OVERDUE,
        },
      });

      if (result.count > 0) {
        console.log(`[Scheduler] Flagged ${result.count} task(s) as overdue`);
      }
    } catch (err) {
      console.error('[Scheduler] Error during overdue check:', err);
    }
  });

  // ── Expired refresh token cleanup ──────────────────────────────────────
  // Runs daily at 2:00 AM to purge expired / revoked tokens
  cron.schedule('0 2 * * *', async () => {
    try {
      const result = await prisma.refreshToken.deleteMany({
        where: {
          OR: [{ expiresAt: { lt: new Date() } }, { revoked: true }],
        },
      });
      console.log(`[Scheduler] Cleaned up ${result.count} expired/revoked refresh tokens`);
    } catch (err) {
      console.error('[Scheduler] Error during token cleanup:', err);
    }
  });

  console.log('[Scheduler] Background jobs started');
}
