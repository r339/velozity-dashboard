import { useState, useEffect, useCallback, useRef } from 'react';
import { ActivityFeedItem } from '../types';
import { dashboardApi } from '../api/dashboard.api';
import { useSocket } from '../contexts/SocketContext';

/**
 * Manages the activity feed for the current user's role.
 *
 * On mount:
 * 1. Fetches the last 20 items from the DB (missed event catch-up).
 * 2. Subscribes to real-time WebSocket events.
 *
 * When new events arrive via WebSocket, they are prepended to the list.
 */
export function useActivityFeed(projectId?: string) {
  const [items, setItems] = useState<ActivityFeedItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const lastFetchedAt = useRef<string | null>(null);
  const { socket, joinProject, leaveProject } = useSocket();

  const fetchMissed = useCallback(async () => {
    try {
      const { data } = await dashboardApi.activityFeed({
        since: lastFetchedAt.current ?? undefined,
        limit: 20,
      });
      setItems(prev => {
        const existingIds = new Set(prev.map(i => i.id));
        const newItems = data.data.filter(i => !existingIds.has(i.id));
        return [...newItems, ...prev].slice(0, 100);
      });
      if (data.data.length > 0) {
        lastFetchedAt.current = data.data[0].createdAt;
      }
    } catch {
      // ignore
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMissed();
  }, [fetchMissed]);

  // Join project room when projectId is provided
  useEffect(() => {
    if (!projectId || !socket) return;
    joinProject(projectId);
    return () => leaveProject(projectId);
  }, [projectId, socket, joinProject, leaveProject]);

  // Real-time subscription
  useEffect(() => {
    if (!socket) return;

    const handleNewActivity = (item: ActivityFeedItem) => {
      setItems(prev => [item, ...prev].slice(0, 100));
      lastFetchedAt.current = item.createdAt;
    };

    socket.on('activity:new', handleNewActivity);

    // On reconnect: fetch missed events since last known timestamp
    socket.on('connect', fetchMissed);

    return () => {
      socket.off('activity:new', handleNewActivity);
      socket.off('connect', fetchMissed);
    };
  }, [socket, fetchMissed]);

  return { items, isLoading };
}
