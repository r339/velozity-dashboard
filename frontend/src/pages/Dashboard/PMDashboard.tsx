import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { format, isAfter, isBefore, addDays } from 'date-fns';
import { PMDashboard } from '../../types';
import { dashboardApi } from '../../api/dashboard.api';
import { ActivityFeed } from '../../components/activity/ActivityFeed';
import { useActivityFeed } from '../../hooks/useActivityFeed';
import { StatusBadge, PriorityBadge } from '../../components/common/Badge';

export function PMDashboardPage() {
  const [data, setData] = useState<PMDashboard | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { items: feedItems, isLoading: feedLoading } = useActivityFeed();

  useEffect(() => {
    dashboardApi.pm().then(({ data: res }) => setData(res.data)).finally(() => setIsLoading(false));
  }, []);

  if (isLoading || !data) {
    return <div className="animate-pulse space-y-4"><div className="h-32 bg-gray-200 rounded-xl" /></div>;
  }

  return (
    <div className="space-y-6">
      {/* Project summaries */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {data.projectSummaries.map(proj => (
          <Link
            key={proj.id}
            to={`/projects/${proj.id}`}
            className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md hover:border-blue-300 transition-all"
          >
            <p className="text-sm font-semibold text-gray-900 truncate">{proj.title}</p>
            <p className="text-xs text-gray-400 mt-0.5">{proj.totalTasks} total tasks</p>
            <div className="mt-3 flex gap-2 flex-wrap">
              {proj.byStatus.IN_PROGRESS > 0 && (
                <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
                  {proj.byStatus.IN_PROGRESS} in progress
                </span>
              )}
              {proj.byStatus.IN_REVIEW > 0 && (
                <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full">
                  {proj.byStatus.IN_REVIEW} in review
                </span>
              )}
              {proj.byStatus.OVERDUE > 0 && (
                <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full">
                  {proj.byStatus.OVERDUE} overdue
                </span>
              )}
            </div>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming due dates */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="text-base font-semibold text-gray-900 mb-4">Due This Week</h2>
          {data.upcomingTasks.length === 0 ? (
            <p className="text-sm text-gray-400">No tasks due this week</p>
          ) : (
            <div className="space-y-3">
              {data.upcomingTasks.map(task => (
                <div key={task.id} className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate">{task.title}</p>
                    <p className="text-xs text-gray-400">{task.project?.title}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <PriorityBadge priority={task.priority} />
                    {task.dueDate && (
                      <span className="text-xs text-gray-500">
                        {format(new Date(task.dueDate), 'MMM d')}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Activity feed */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="text-base font-semibold text-gray-900 mb-4">Recent Activity</h2>
          <ActivityFeed items={feedItems} isLoading={feedLoading} />
        </div>
      </div>
    </div>
  );
}
