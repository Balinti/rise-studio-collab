'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/components/AuthProvider';
import { getLocalProjects, LocalProject } from '@/lib/localStore';

export default function ProjectsPage() {
  const { user, isAuthenticated } = useAuth();
  const [localProjects, setLocalProjects] = useState<LocalProject[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Load local projects
    const projects = getLocalProjects();
    setLocalProjects(projects);
    setLoading(false);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Projects</h1>
            <p className="text-gray-600 mt-1">
              {isAuthenticated
                ? 'Your session handoff projects'
                : 'Local projects (sign in to sync to cloud)'}
            </p>
          </div>
          <Link
            href="/app"
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700"
          >
            + New Project
          </Link>
        </div>

        {!isAuthenticated && localProjects.length > 0 && (
          <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-xl">
            <p className="text-amber-800 text-sm">
              These projects are stored locally in your browser. Sign in to sync them to the cloud and access from anywhere.
            </p>
          </div>
        )}

        {localProjects.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
              </svg>
            </div>
            <h2 className="text-lg font-semibold text-gray-900 mb-2">No projects yet</h2>
            <p className="text-gray-600 mb-4">Create your first project to start collaborating.</p>
            <Link
              href="/app"
              className="inline-block px-6 py-3 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700"
            >
              Create Project
            </Link>
          </div>
        ) : (
          <div className="grid gap-4">
            {localProjects.map((project) => (
              <Link
                key={project.id}
                href={`/projects/${project.id}`}
                className="block p-6 bg-white border border-gray-200 rounded-xl hover:border-indigo-300 hover:shadow-md transition-all"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">{project.name}</h3>
                    <p className="text-sm text-gray-500 mt-1">
                      {project.versions.length} version{project.versions.length !== 1 ? 's' : ''}
                      {' · '}
                      Created {new Date(project.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {!isAuthenticated && (
                      <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded text-xs">
                        Local
                      </span>
                    )}
                    <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </div>
                {project.versions.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-gray-100">
                    <p className="text-sm text-gray-600">
                      Latest: v{project.versions[project.versions.length - 1].number}
                      {project.versions[project.versions.length - 1].notes && (
                        <span className="ml-2 text-gray-400">
                          – {project.versions[project.versions.length - 1].notes.slice(0, 50)}
                          {project.versions[project.versions.length - 1].notes.length > 50 ? '...' : ''}
                        </span>
                      )}
                    </p>
                  </div>
                )}
              </Link>
            ))}
          </div>
        )}

        {/* Logged in user info */}
        {isAuthenticated && user && (
          <div className="mt-8 p-4 bg-green-50 border border-green-200 rounded-xl">
            <p className="text-green-800 text-sm">
              Signed in as <strong>{user.email}</strong>. Your projects will sync automatically.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
