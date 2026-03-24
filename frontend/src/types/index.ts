// ─── Enums ────────────────────────────────────────────────────────────────────

export type Role = 'ADMIN' | 'PROJECT_MANAGER' | 'DEVELOPER';

export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE' | 'OVERDUE';

export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

// ─── Entities ─────────────────────────────────────────────────────────────────

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  isOnline?: boolean;
  createdAt?: string;
}

export interface Client {
  id: string;
  name: string;
  email?: string;
}

export interface Project {
  id: string;
  title: string;
  description?: string;
  client: Client;
  createdBy: Pick<User, 'id' | 'name'>;
  createdAt: string;
  updatedAt: string;
  _count?: { tasks: number };
  tasks?: Task[];
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  projectId: string;
  project?: Pick<Project, 'id' | 'title'>;
  assignedTo?: Pick<User, 'id' | 'name'> | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate?: string | null;
  isOverdue: boolean;
  createdAt: string;
  updatedAt: string;
  _count?: { activityLogs: number };
  activityLogs?: ActivityLog[];
}

export interface ActivityLog {
  id: string;
  taskId: string;
  userId: string;
  user: Pick<User, 'id' | 'name'>;
  fromStatus?: TaskStatus;
  toStatus: TaskStatus;
  changedAt: string;
}

export interface ActivityFeedItem {
  id: string;
  projectId: string;
  project: Pick<Project, 'id' | 'title'>;
  userId: string;
  user: Pick<User, 'id' | 'name'>;
  taskId?: string;
  task?: Pick<Task, 'id' | 'title'> | null;
  action: string;
  description: string;
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  taskId?: string;
  task?: Pick<Task, 'id' | 'title'> | null;
  message: string;
  isRead: boolean;
  createdAt: string;
}

// ─── API Response Wrappers ─────────────────────────────────────────────────────

export interface ApiSuccess<T> {
  success: true;
  data: T;
}

export interface ApiError {
  success: false;
  error: {
    code: string;
    message: string;
  };
}

// ─── Dashboard types ──────────────────────────────────────────────────────────

export interface AdminDashboard {
  totalProjects: number;
  tasksByStatus: Record<TaskStatus, number>;
  overdueCount: number;
  totalUsers: number;
  activeUsersOnline: number;
}

export interface PMDashboard {
  projectSummaries: Array<{
    id: string;
    title: string;
    totalTasks: number;
    byStatus: Record<TaskStatus, number>;
  }>;
  tasksByPriority: Record<TaskPriority, number>;
  upcomingTasks: Task[];
}

export interface DeveloperDashboard {
  activeTasks: Task[];
  stats: {
    totalAssigned: number;
    completed: number;
    active: number;
  };
}

// ─── Filter params (serializable as URL query params) ─────────────────────────

export interface TaskFilters {
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDateFrom?: string;
  dueDateTo?: string;
  projectId?: string;
}
