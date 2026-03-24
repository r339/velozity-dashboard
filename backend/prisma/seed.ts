import { PrismaClient, Role, TaskStatus, TaskPriority } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // ----- USERS -----
  const passwordHash = await bcrypt.hash('password123', 12);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@velozity.com' },
    update: {},
    create: { email: 'admin@velozity.com', passwordHash, name: 'Alex Admin', role: Role.ADMIN },
  });

  const pm1 = await prisma.user.upsert({
    where: { email: 'pm1@velozity.com' },
    update: {},
    create: { email: 'pm1@velozity.com', passwordHash, name: 'Priya Sharma', role: Role.PROJECT_MANAGER },
  });

  const pm2 = await prisma.user.upsert({
    where: { email: 'pm2@velozity.com' },
    update: {},
    create: { email: 'pm2@velozity.com', passwordHash, name: 'Marcus Chen', role: Role.PROJECT_MANAGER },
  });

  const dev1 = await prisma.user.upsert({
    where: { email: 'dev1@velozity.com' },
    update: {},
    create: { email: 'dev1@velozity.com', passwordHash, name: 'Ravi Kumar', role: Role.DEVELOPER },
  });

  const dev2 = await prisma.user.upsert({
    where: { email: 'dev2@velozity.com' },
    update: {},
    create: { email: 'dev2@velozity.com', passwordHash, name: 'Aisha Patel', role: Role.DEVELOPER },
  });

  const dev3 = await prisma.user.upsert({
    where: { email: 'dev3@velozity.com' },
    update: {},
    create: { email: 'dev3@velozity.com', passwordHash, name: 'James Okonkwo', role: Role.DEVELOPER },
  });

  const dev4 = await prisma.user.upsert({
    where: { email: 'dev4@velozity.com' },
    update: {},
    create: { email: 'dev4@velozity.com', passwordHash, name: 'Sofia Reyes', role: Role.DEVELOPER },
  });

  console.log('✅ Users created');

  // ----- CLIENTS -----
  const clientA = await prisma.client.upsert({
    where: { id: 'client-a-seed' },
    update: {},
    create: { id: 'client-a-seed', name: 'Acme Corp', email: 'contact@acme.com' },
  });

  const clientB = await prisma.client.upsert({
    where: { id: 'client-b-seed' },
    update: {},
    create: { id: 'client-b-seed', name: 'Bloom Digital', email: 'hello@bloom.io' },
  });

  const clientC = await prisma.client.upsert({
    where: { id: 'client-c-seed' },
    update: {},
    create: { id: 'client-c-seed', name: 'NovaTech Systems', email: 'info@novatech.dev' },
  });

  console.log('✅ Clients created');

  // ----- PROJECTS -----
  const now = new Date();
  const pastDate = (daysAgo: number) => new Date(now.getTime() - daysAgo * 86400000);
  const futureDate = (daysAhead: number) => new Date(now.getTime() + daysAhead * 86400000);

  const project1 = await prisma.project.upsert({
    where: { id: 'project-1-seed' },
    update: {},
    create: {
      id: 'project-1-seed',
      title: 'Acme E-Commerce Platform',
      description: 'Full redesign and rebuild of the Acme online store with a new checkout flow.',
      clientId: clientA.id,
      createdById: pm1.id,
    },
  });

  const project2 = await prisma.project.upsert({
    where: { id: 'project-2-seed' },
    update: {},
    create: {
      id: 'project-2-seed',
      title: 'Bloom Marketing Dashboard',
      description: 'Internal analytics dashboard for Bloom Digital campaign reporting.',
      clientId: clientB.id,
      createdById: pm2.id,
    },
  });

  const project3 = await prisma.project.upsert({
    where: { id: 'project-3-seed' },
    update: {},
    create: {
      id: 'project-3-seed',
      title: 'NovaTech API Integration',
      description: 'REST API integrations between NovaTech systems and third-party providers.',
      clientId: clientC.id,
      createdById: pm1.id,
    },
  });

  console.log('✅ Projects created');

  // ----- TASKS: Project 1 -----
  const p1tasks = await Promise.all([
    prisma.task.upsert({
      where: { id: 'task-p1-1' },
      update: {},
      create: {
        id: 'task-p1-1',
        title: 'Set up CI/CD pipeline',
        description: 'Configure GitHub Actions for automated testing and deployment.',
        projectId: project1.id,
        assignedToId: dev1.id,
        status: TaskStatus.DONE,
        priority: TaskPriority.HIGH,
        dueDate: pastDate(10),
      },
    }),
    prisma.task.upsert({
      where: { id: 'task-p1-2' },
      update: {},
      create: {
        id: 'task-p1-2',
        title: 'Implement product catalog API',
        description: 'Build CRUD endpoints for product management with pagination and filtering.',
        projectId: project1.id,
        assignedToId: dev1.id,
        status: TaskStatus.IN_REVIEW,
        priority: TaskPriority.CRITICAL,
        dueDate: futureDate(3),
      },
    }),
    prisma.task.upsert({
      where: { id: 'task-p1-3' },
      update: {},
      create: {
        id: 'task-p1-3',
        title: 'Build shopping cart UI',
        description: 'React components for cart state management and UI interactions.',
        projectId: project1.id,
        assignedToId: dev2.id,
        status: TaskStatus.IN_PROGRESS,
        priority: TaskPriority.HIGH,
        dueDate: futureDate(7),
      },
    }),
    prisma.task.upsert({
      where: { id: 'task-p1-4',
      },
      update: {},
      create: {
        id: 'task-p1-4',
        title: 'Payment gateway integration',
        description: 'Integrate Stripe for checkout with PCI-compliant token handling.',
        projectId: project1.id,
        assignedToId: dev3.id,
        status: TaskStatus.TODO,
        priority: TaskPriority.CRITICAL,
        dueDate: futureDate(14),
      },
    }),
    prisma.task.upsert({
      where: { id: 'task-p1-5' },
      update: {},
      create: {
        id: 'task-p1-5',
        title: 'Write unit tests for checkout flow',
        description: 'Jest + React Testing Library coverage for cart and checkout components.',
        projectId: project1.id,
        assignedToId: dev2.id,
        status: TaskStatus.OVERDUE,
        priority: TaskPriority.MEDIUM,
        dueDate: pastDate(5),
        isOverdue: true,
      },
    }),
    prisma.task.upsert({
      where: { id: 'task-p1-6' },
      update: {},
      create: {
        id: 'task-p1-6',
        title: 'SEO metadata implementation',
        description: 'Add dynamic meta tags, structured data, and sitemap generation.',
        projectId: project1.id,
        assignedToId: dev4.id,
        status: TaskStatus.OVERDUE,
        priority: TaskPriority.LOW,
        dueDate: pastDate(3),
        isOverdue: true,
      },
    }),
  ]);

  // ----- TASKS: Project 2 -----
  const p2tasks = await Promise.all([
    prisma.task.upsert({
      where: { id: 'task-p2-1' },
      update: {},
      create: {
        id: 'task-p2-1',
        title: 'Dashboard layout design',
        description: 'Create wireframes and implement responsive layout grid.',
        projectId: project2.id,
        assignedToId: dev4.id,
        status: TaskStatus.DONE,
        priority: TaskPriority.HIGH,
        dueDate: pastDate(8),
      },
    }),
    prisma.task.upsert({
      where: { id: 'task-p2-2' },
      update: {},
      create: {
        id: 'task-p2-2',
        title: 'Connect Google Analytics API',
        description: 'OAuth2 flow and data fetching from GA4 reporting API.',
        projectId: project2.id,
        assignedToId: dev3.id,
        status: TaskStatus.IN_PROGRESS,
        priority: TaskPriority.CRITICAL,
        dueDate: futureDate(5),
      },
    }),
    prisma.task.upsert({
      where: { id: 'task-p2-3' },
      update: {},
      create: {
        id: 'task-p2-3',
        title: 'Build campaign performance charts',
        description: 'Recharts visualizations for CTR, impressions, and conversions.',
        projectId: project2.id,
        assignedToId: dev4.id,
        status: TaskStatus.TODO,
        priority: TaskPriority.HIGH,
        dueDate: futureDate(10),
      },
    }),
    prisma.task.upsert({
      where: { id: 'task-p2-4' },
      update: {},
      create: {
        id: 'task-p2-4',
        title: 'User roles & permissions',
        description: 'Role-based access for client viewers vs. internal editors.',
        projectId: project2.id,
        assignedToId: dev1.id,
        status: TaskStatus.IN_REVIEW,
        priority: TaskPriority.HIGH,
        dueDate: futureDate(2),
      },
    }),
    prisma.task.upsert({
      where: { id: 'task-p2-5' },
      update: {},
      create: {
        id: 'task-p2-5',
        title: 'Export to PDF/CSV',
        description: 'Allow report export with date-range filtering.',
        projectId: project2.id,
        assignedToId: dev2.id,
        status: TaskStatus.TODO,
        priority: TaskPriority.MEDIUM,
        dueDate: futureDate(18),
      },
    }),
  ]);

  // ----- TASKS: Project 3 -----
  const p3tasks = await Promise.all([
    prisma.task.upsert({
      where: { id: 'task-p3-1' },
      update: {},
      create: {
        id: 'task-p3-1',
        title: 'API spec documentation',
        description: 'OpenAPI 3.0 spec for all integration endpoints.',
        projectId: project3.id,
        assignedToId: dev3.id,
        status: TaskStatus.DONE,
        priority: TaskPriority.MEDIUM,
        dueDate: pastDate(12),
      },
    }),
    prisma.task.upsert({
      where: { id: 'task-p3-2' },
      update: {},
      create: {
        id: 'task-p3-2',
        title: 'Webhook ingestion service',
        description: 'Reliable webhook receiver with signature verification and retry logic.',
        projectId: project3.id,
        assignedToId: dev1.id,
        status: TaskStatus.IN_PROGRESS,
        priority: TaskPriority.CRITICAL,
        dueDate: futureDate(4),
      },
    }),
    prisma.task.upsert({
      where: { id: 'task-p3-3' },
      update: {},
      create: {
        id: 'task-p3-3',
        title: 'Data transformation pipeline',
        description: 'ETL pipeline to normalize data formats across provider APIs.',
        projectId: project3.id,
        assignedToId: dev2.id,
        status: TaskStatus.TODO,
        priority: TaskPriority.HIGH,
        dueDate: futureDate(9),
      },
    }),
    prisma.task.upsert({
      where: { id: 'task-p3-4' },
      update: {},
      create: {
        id: 'task-p3-4',
        title: 'Error handling & alerting',
        description: 'Structured error responses and Slack alerting for integration failures.',
        projectId: project3.id,
        assignedToId: dev4.id,
        status: TaskStatus.TODO,
        priority: TaskPriority.HIGH,
        dueDate: futureDate(11),
      },
    }),
    prisma.task.upsert({
      where: { id: 'task-p3-5' },
      update: {},
      create: {
        id: 'task-p3-5',
        title: 'Integration test suite',
        description: 'End-to-end tests using mock provider APIs in a staging environment.',
        projectId: project3.id,
        assignedToId: dev3.id,
        status: TaskStatus.TODO,
        priority: TaskPriority.MEDIUM,
        dueDate: futureDate(16),
      },
    }),
  ]);

  console.log('✅ Tasks created');

  // ----- ACTIVITY LOGS & FEED -----
  // Create historical activity so the feed is not empty on first load
  const createActivity = async (
    taskId: string,
    projectId: string,
    userId: string,
    fromStatus: TaskStatus | null,
    toStatus: TaskStatus,
    daysAgo: number
  ) => {
    const ts = pastDate(daysAgo);
    const user = [admin, pm1, pm2, dev1, dev2, dev3, dev4].find(u => u.id === userId)!;
    const task = [...p1tasks, ...p2tasks, ...p3tasks].find(t => t.id === taskId)!;
    const description = fromStatus
      ? `${user.name} moved "${task.title}" from ${fromStatus.replace('_', ' ')} → ${toStatus.replace('_', ' ')}`
      : `${user.name} created task "${task.title}"`;

    await prisma.activityLog.create({
      data: { taskId, userId, fromStatus: fromStatus ?? undefined, toStatus, changedAt: ts },
    });
    await prisma.activityFeedItem.create({
      data: { projectId, userId, taskId, action: 'STATUS_CHANGE', description, createdAt: ts },
    });
  };

  await createActivity('task-p1-1', project1.id, dev1.id, null, TaskStatus.TODO, 20);
  await createActivity('task-p1-1', project1.id, dev1.id, TaskStatus.TODO, TaskStatus.IN_PROGRESS, 18);
  await createActivity('task-p1-1', project1.id, dev1.id, TaskStatus.IN_PROGRESS, TaskStatus.IN_REVIEW, 12);
  await createActivity('task-p1-1', project1.id, pm1.id, TaskStatus.IN_REVIEW, TaskStatus.DONE, 10);
  await createActivity('task-p1-2', project1.id, dev1.id, null, TaskStatus.TODO, 15);
  await createActivity('task-p1-2', project1.id, dev1.id, TaskStatus.TODO, TaskStatus.IN_PROGRESS, 10);
  await createActivity('task-p1-2', project1.id, dev1.id, TaskStatus.IN_PROGRESS, TaskStatus.IN_REVIEW, 2);
  await createActivity('task-p1-3', project1.id, dev2.id, null, TaskStatus.TODO, 14);
  await createActivity('task-p1-3', project1.id, dev2.id, TaskStatus.TODO, TaskStatus.IN_PROGRESS, 7);
  await createActivity('task-p2-1', project2.id, dev4.id, null, TaskStatus.TODO, 18);
  await createActivity('task-p2-1', project2.id, dev4.id, TaskStatus.TODO, TaskStatus.IN_PROGRESS, 14);
  await createActivity('task-p2-1', project2.id, dev4.id, TaskStatus.IN_PROGRESS, TaskStatus.IN_REVIEW, 10);
  await createActivity('task-p2-1', project2.id, pm2.id, TaskStatus.IN_REVIEW, TaskStatus.DONE, 8);
  await createActivity('task-p2-2', project2.id, dev3.id, null, TaskStatus.TODO, 10);
  await createActivity('task-p2-2', project2.id, dev3.id, TaskStatus.TODO, TaskStatus.IN_PROGRESS, 6);
  await createActivity('task-p2-4', project2.id, dev1.id, null, TaskStatus.TODO, 9);
  await createActivity('task-p2-4', project2.id, dev1.id, TaskStatus.TODO, TaskStatus.IN_PROGRESS, 5);
  await createActivity('task-p2-4', project2.id, dev1.id, TaskStatus.IN_PROGRESS, TaskStatus.IN_REVIEW, 1);
  await createActivity('task-p3-1', project3.id, dev3.id, null, TaskStatus.TODO, 22);
  await createActivity('task-p3-1', project3.id, dev3.id, TaskStatus.TODO, TaskStatus.IN_PROGRESS, 17);
  await createActivity('task-p3-1', project3.id, dev3.id, TaskStatus.IN_PROGRESS, TaskStatus.DONE, 12);

  console.log('✅ Activity logs and feed created');

  // ----- NOTIFICATIONS -----
  await prisma.notification.createMany({
    data: [
      {
        userId: dev1.id,
        taskId: 'task-p1-2',
        message: 'You were assigned to "Implement product catalog API"',
        isRead: true,
      },
      {
        userId: dev2.id,
        taskId: 'task-p1-3',
        message: 'You were assigned to "Build shopping cart UI"',
        isRead: false,
      },
      {
        userId: pm1.id,
        taskId: 'task-p1-2',
        message: 'Task "Implement product catalog API" has been moved to In Review',
        isRead: false,
      },
      {
        userId: pm2.id,
        taskId: 'task-p2-4',
        message: 'Task "User roles & permissions" has been moved to In Review',
        isRead: false,
      },
      {
        userId: dev4.id,
        taskId: 'task-p3-4',
        message: 'You were assigned to "Error handling & alerting"',
        isRead: false,
      },
    ],
  });

  console.log('✅ Notifications created');
  console.log('\n🎉 Database seeded successfully!');
  console.log('\nLogin credentials (all passwords: password123):');
  console.log('  Admin:            admin@velozity.com');
  console.log('  Project Manager:  pm1@velozity.com | pm2@velozity.com');
  console.log('  Developer:        dev1@velozity.com | dev2@velozity.com | dev3@velozity.com | dev4@velozity.com');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
