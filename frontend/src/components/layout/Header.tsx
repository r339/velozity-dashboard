import React from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../contexts/SocketContext';
import { NotificationDropdown } from '../notifications/NotificationDropdown';

interface HeaderProps {
  title: string;
}

export function Header({ title }: HeaderProps) {
  const { user, logout } = useAuth();
  const { isConnected } = useSocket();

  return (
    <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
      <h1 className="text-xl font-bold text-gray-900">{title}</h1>

      <div className="flex items-center gap-4">
        {/* Real-time connection indicator */}
        <span
          className={`flex items-center gap-1.5 text-xs font-medium ${
            isConnected ? 'text-green-600' : 'text-gray-400'
          }`}
          title={isConnected ? 'Real-time connected' : 'Connecting...'}
        >
          <span className={`h-2 w-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-gray-300'}`} />
          {isConnected ? 'Live' : 'Offline'}
        </span>

        <NotificationDropdown />

        <button
          onClick={logout}
          className="text-sm text-gray-500 hover:text-gray-700 border border-gray-200 rounded-lg px-3 py-1.5 hover:bg-gray-50 transition-colors"
        >
          Sign out
        </button>
      </div>
    </header>
  );
}
