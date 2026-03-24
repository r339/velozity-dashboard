import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Project, Task } from '../../types';
import { projectsApi } from '../../api/projects.api';
import { TaskCard } from '../../components/tasks/TaskCard';
import { TaskForm } from '../../components/tasks/TaskForm';
import { Modal } from '../../components/common/Modal';
import { ActivityFeed } from '../../components/activity/ActivityFeed';
import { useActivityFeed } from '../../hooks/useActivityFeed';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../contexts/SocketContext';

export function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { socket } = useSocket();
  const [project, setProject] = useState<Project | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showTaskForm, setShowTaskForm] = useState(false);
  const { items: feedItems, isLoading: feedLoading } = useActivityFeed(id);

  const canCreateTask = user?.role === 'ADMIN' || user?.role === 'PROJECT_MANAGER';

  useEffect(() => {
    if (!id) return;
    projectsApi.get(id)
      .then(({ data }) => setProject(data.data))
      .finally(() => setIsLoading(false));
  }, [id]);

  // Real-time task updates from Socket.io
  useEffect(() => {
    if (!socket || !id) return;

    socket.on('task:updated', (updated: Task) => {
      setProject(prev => prev ? {
        ...prev,
        tasks: prev.tasks?.map(t => t.id === updated.id ? updated : t),
      } : prev);
    });

    socket.on('task:created', (created: Task) => {
      setProject(prev => prev ? {
        ...prev,
        tasks: [...(prev.tasks ?? []), created],
      } : prev);
    });

    socket.on('task:deleted', ({ id: deletedId }: { id: string }) => {
      setProject(prev => prev ? {
        ...prev,
        tasks: prev.tasks?.filter(t => t.id !== deletedId),
      } : prev);
    });

    return () => {
      socket.off('task:updated');
      socket.off('task:created');
      socket.off('task:deleted');
    };
  }, [socket, id]);

  const handleTaskUpdated = (updated: Task) => {
    setProject(prev => prev ? {
      ...prev,
      tasks: prev.tasks?.map(t => t.id === updated.id ? updated : t),
    } : prev);
  };

  const handleTaskCreated = (task: Task) => {
    setProject(prev => prev ? {
      ...prev,
      tasks: [...(prev.tasks ?? []), task],
    } : prev);
    setShowTaskForm(false);
  };

  if (isLoading) {
    return <div className="animate-pulse space-y-4"><div className="h-64 bg-gray-200 rounded-xl" /></div>;
  }

  if (!project) {
    return <div className="text-center py-12 text-gray-500">Project not found.</div>;
  }

  const tasks = project.tasks ?? [];
  const statusGroups = {
    TODO: tasks.filter(t => t.status === 'TODO'),
    IN_PROGRESS: tasks.filter(t => t.status === 'IN_PROGRESS'),
    IN_REVIEW: tasks.filter(t => t.status === 'IN_REVIEW'),
    DONE: tasks.filter(t => t.status === 'DONE'),
    OVERDUE: tasks.filter(t => t.status === 'OVERDUE'),
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{project.title}</h1>
            <p className="text-sm text-gray-500 mt-1">
              Client: <strong>{project.client.name}</strong> · PM: <strong>{project.createdBy.name}</strong>
            </p>
            {project.description && (
              <p className="text-sm text-gray-600 mt-2">{project.description}</p>
            )}
          </div>
          {canCreateTask && (
            <button
              onClick={() => setShowTaskForm(true)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-xl hover:bg-blue-700 transition-colors shrink-0"
            >
              + Add Task
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Kanban columns */}
        <div className="xl:col-span-2">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(Object.entries(statusGroups) as [string, Task[]][]).map(([status, groupTasks]) => (
              <div key={status} className="space-y-3">
                <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide flex items-center gap-2">
                  {status.replace('_', ' ')}
                  <span className="bg-gray-100 text-gray-600 text-xs px-2 py-0.5 rounded-full">
                    {groupTasks.length}
                  </span>
                </h3>
                <div className="space-y-3">
                  {groupTasks.map(task => (
                    <TaskCard key={task.id} task={task} onUpdated={handleTaskUpdated} />
                  ))}
                  {groupTasks.length === 0 && (
                    <div className="h-16 border-2 border-dashed border-gray-200 rounded-xl flex items-center justify-center text-xs text-gray-400">
                      Empty
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Activity feed */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="text-base font-semibold text-gray-900 mb-4">Activity Feed</h2>
          <ActivityFeed items={feedItems} isLoading={feedLoading} />
        </div>
      </div>

      <Modal isOpen={showTaskForm} onClose={() => setShowTaskForm(false)} title="New Task" size="lg">
        <TaskForm
          projectId={project.id}
          onSuccess={handleTaskCreated}
          onCancel={() => setShowTaskForm(false)}
        />
      </Modal>
    </div>
  );
}
