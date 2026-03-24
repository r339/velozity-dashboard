import React, { useEffect, useState } from 'react';
import { AdminDashboard } from '../../types';
import { dashboardApi } from '../../api/dashboard.api';
import { ActivityFeed } from '../../components/activity/ActivityFeed';
import { useActivityFeed } from '../../hooks/useActivityFeed';
import { TaskStatus } from '../../types';

const STATUS_LABELS: Record<TaskStatus, string> = {
  TODO: 'To Do',
  IN_PROGRESS: 'In Progress',
  IN_REVIEW: 'In Review',
  DONE: 'Done',
  OVERDUE: 'Overdue',
};

export function AdminDashboardPage() {
  const [data, setData] = useState<AdminDashboard | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { items: feedItems, isLoading: feedLoading } = useActivityFeed();

  useEffect(() => {
    dashboardApi.admin().then(({ data: res }) => {
      setData(res.data);
    }).finally(() => setIsLoading(false));
  }, []);

  if (isLoading || !data) {
    return <div className="animate-pulse space-y-4"><div className="h-32 bg-gray-200 rounded-xl" /></div>;
  }

  const statCards = [
    { label: 'Total Projects', value: data.totalProjects, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Overdue Tasks', value: data.overdueCount, color: 'text-red-600', bg: 'bg-red-50' },
    { label: 'Team Members', value: data.totalUsers, color: 'text-purple-600', bg: 'bg-purple-50' },
    { label: 'Online Now', value: data.activeUsersOnline, color: 'text-green-600', bg: 'bg-green-50' },
  ];

  return (
    <div className="space-y-6">
      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map(card => (
          <div key={card.label} className={`${card.bg} rounded-xl p-5`}>
            <p className="text-sm font-medium text-gray-500">{card.label}</p>
            <p className={`text-3xl font-bold mt-1 ${card.color}`}>{card.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Tasks by status */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="text-base font-semibold text-gray-900 mb-4">Tasks by Status</h2>
          <div className="space-y-3">
            {(Object.keys(STATUS_LABELS) as TaskStatus[]).map(status => {
              const count = data.tasksByStatus[status] ?? 0;
              const total = Object.values(data.tasksByStatus).reduce((a, b) => a + b, 0);
              const pct = total > 0 ? Math.round((count / total) * 100) : 0;
              return (
                <div key={status}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-600">{STATUS_LABELS[status]}</span>
                    <span className="font-medium">{count}</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${status === 'OVERDUE' ? 'bg-red-500' : status === 'DONE' ? 'bg-green-500' : 'bg-blue-500'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Global activity feed */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="text-base font-semibold text-gray-900 mb-4">Global Activity Feed</h2>
          <ActivityFeed items={feedItems} isLoading={feedLoading} />
        </div>
      </div>
    </div>
  );
}
