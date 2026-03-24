import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

const adminLinks = [
  { to: '/dashboard', label: 'Dashboard', icon: '▦' },
  { to: '/projects', label: 'Projects', icon: '📁' },
  { to: '/tasks', label: 'All Tasks', icon: '✓' },
];

const pmLinks = [
  { to: '/dashboard', label: 'Dashboard', icon: '▦' },
  { to: '/projects', label: 'My Projects', icon: '📁' },
  { to: '/tasks', label: 'Tasks', icon: '✓' },
];

const devLinks = [
  { to: '/dashboard', label: 'Dashboard', icon: '▦' },
  { to: '/tasks', label: 'My Tasks', icon: '✓' },
];

export function Sidebar() {
  const { user } = useAuth();
  const links = user?.role === 'ADMIN' ? adminLinks
    : user?.role === 'PROJECT_MANAGER' ? pmLinks
    : devLinks;

  return (
    <aside className="w-64 bg-gray-900 text-white flex flex-col">
      {/* Brand */}
      <div className="px-6 py-5 border-b border-gray-700">
        <p className="text-lg font-bold tracking-tight text-white">⚡ Velozity</p>
        <p className="text-xs text-gray-400 mt-0.5">Project Dashboard</p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {links.map(link => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-300 hover:bg-gray-800 hover:text-white'
              }`
            }
          >
            <span>{link.icon}</span>
            {link.label}
          </NavLink>
        ))}
      </nav>

      {/* User info */}
      {user && (
        <div className="px-4 py-3 border-t border-gray-700">
          <p className="text-sm font-medium text-white truncate">{user.name}</p>
          <p className="text-xs text-gray-400 truncate">{user.role.replace('_', ' ')}</p>
        </div>
      )}
    </aside>
  );
}
