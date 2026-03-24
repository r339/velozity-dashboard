import React from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { Project } from '../../types';

interface ProjectCardProps {
  project: Project;
}

export function ProjectCard({ project }: ProjectCardProps) {
  return (
    <Link
      to={`/projects/${project.id}`}
      className="block bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md hover:border-blue-300 transition-all"
    >
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-base font-semibold text-gray-900">{project.title}</h3>
          <p className="mt-0.5 text-sm text-gray-500">{project.client.name}</p>
        </div>
        <span className="text-xs text-gray-400 shrink-0 ml-2">
          {format(new Date(project.createdAt), 'MMM d, yyyy')}
        </span>
      </div>

      {project.description && (
        <p className="mt-2 text-sm text-gray-500 line-clamp-2">{project.description}</p>
      )}

      <div className="mt-4 flex items-center gap-4">
        <span className="text-sm text-gray-500">
          <span className="font-medium text-gray-700">{project._count?.tasks ?? 0}</span> tasks
        </span>
        <span className="text-sm text-gray-400">PM: {project.createdBy.name}</span>
      </div>
    </Link>
  );
}
