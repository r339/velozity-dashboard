import React, { useEffect, useState } from 'react';
import { DeveloperDashboard, Task } from '../../types';
import { dashboardApi } from '../../api/dashboard.api';
import { TaskCard } from '../../components/tasks/TaskCard';
import { ActivityFeed } from '../../components/activity/ActivityFeed';
import { useActivityFeed } from '../../hooks/useActivityFeed';

export function DeveloperDashboardPage() {
  const [data, setData] = useState<DeveloperDashboard | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { items: feedItems, isLoading: feedLoading } = useActivityFeed();

  useEffect(() => {
    dashboardApi.developer()
      .then(({ data: res }) => setData(res.data))
      .finally(() => setIsLoading(false));
  }, []);

  const handleTaskUpdated = (updated: Task) => {
    if (!data) return;
    setData(d => d
      ? {
        ...d,
        activeTasks: d.activeTasks.map(t => t.id === updated.id ? updated : t),
      }
      : d
    );
  };

  if (isLoading || !data) {
    return <div className="animate-pulse space-y-4"><div className="h-32 bg-gray-200 rounded-xl" /></div>;
  }

  const { activeTasks, stats } = data;

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-blue-50 rounded-xl p-5">
          <p className="text-sm text-gray-500">Total Assigned</p>
          <p className="text-3xl font-bold text-blue-600 mt-1">{stats.totalAssigned}</p>
        </div>
        <div className="bg-green-50 rounded-xl p-5">
          <p className="text-sm text-gray-500">Completed</p>
          <p className="text-3xl font-bold text-green-600 mt-1">{stats.completed}</p>
        </div>
        <div className="bg-orange-50 rounded-xl p-5">
          <p className="text-sm text-gray-500">Active</p>
          <p className="text-3xl font-bold text-orange-500 mt-1">{stats.active}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Active tasks */}
        <div className="lg:col-span-2 space-y-3">
          <h2 className="text-base font-semibold text-gray-900">My Active Tasks</h2>
          {activeTasks.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-200 p-8 text-center text-gray-400">
              No active tasks 🎉
            </div>
          ) : (
            <div className="space-y-3">
              {activeTasks.map(task => (
                <TaskCard key={task.id} task={task} onUpdated={handleTaskUpdated} />
              ))}
            </div>
          )}
        </div>

        {/* Activity feed */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="text-base font-semibold text-gray-900 mb-4">My Activity</h2>
          <ActivityFeed items={feedItems} isLoading={feedLoading} />
        </div>
      </div>
    </div>
  );
}
