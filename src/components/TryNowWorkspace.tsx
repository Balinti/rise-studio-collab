'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from './AuthProvider';
import WaveformPlayer from './WaveformPlayer';
import {
  getLocalProjects,
  createLocalProject,
  addLocalVersion,
  addLocalComment,
  addLocalTask,
  updateLocalTask,
  LocalProject,
  LocalVersion,
  LocalTask,
} from '@/lib/localStore';

// Demo audio for anonymous users to test waveform
const DEMO_AUDIO_URL = '/demo-track.mp3';

export default function TryNowWorkspace() {
  const { user, isAuthenticated } = useAuth();
  const [projects, setProjects] = useState<LocalProject[]>([]);
  const [activeProject, setActiveProject] = useState<LocalProject | null>(null);
  const [activeVersion, setActiveVersion] = useState<LocalVersion | null>(null);
  const [newProjectName, setNewProjectName] = useState('');
  const [newVersionNotes, setNewVersionNotes] = useState('');
  const [newComment, setNewComment] = useState('');
  const [newCommentAuthor, setNewCommentAuthor] = useState('');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [selectedTime, setSelectedTime] = useState<number | null>(null);
  const [showUpgradePrompt, setShowUpgradePrompt] = useState(false);
  const [morningMode, setMorningMode] = useState(false);

  // Load local projects
  useEffect(() => {
    const localProjects = getLocalProjects();
    setProjects(localProjects);
    if (localProjects.length > 0 && !activeProject) {
      setActiveProject(localProjects[0]);
      if (localProjects[0].versions.length > 0) {
        setActiveVersion(localProjects[0].versions[localProjects[0].versions.length - 1]);
      }
    }
  }, [activeProject]);

  const handleCreateProject = useCallback(() => {
    if (!newProjectName.trim()) return;
    const project = createLocalProject(newProjectName.trim());
    setProjects(prev => [...prev, project]);
    setActiveProject(project);
    setActiveVersion(null);
    setNewProjectName('');
  }, [newProjectName]);

  const handleAddVersion = useCallback(() => {
    if (!activeProject || !newVersionNotes.trim()) return;
    const version = addLocalVersion(activeProject.id, newVersionNotes.trim());
    if (version) {
      const updatedProjects = getLocalProjects();
      setProjects(updatedProjects);
      const updatedProject = updatedProjects.find(p => p.id === activeProject.id);
      if (updatedProject) {
        setActiveProject(updatedProject);
        setActiveVersion(version);
      }
    }
    setNewVersionNotes('');
  }, [activeProject, newVersionNotes]);

  const handleAddComment = useCallback(() => {
    if (!activeProject || !activeVersion || !newComment.trim()) return;
    const authorName = isAuthenticated ? user?.email || 'User' : newCommentAuthor || 'Anonymous';
    addLocalComment(activeProject.id, activeVersion.id, {
      authorName,
      body: newComment.trim(),
      timeStartMs: selectedTime ?? undefined,
    });
    const updatedProjects = getLocalProjects();
    setProjects(updatedProjects);
    const updatedProject = updatedProjects.find(p => p.id === activeProject.id);
    if (updatedProject) {
      setActiveProject(updatedProject);
      const updatedVersion = updatedProject.versions.find(v => v.id === activeVersion.id);
      if (updatedVersion) setActiveVersion(updatedVersion);
    }
    setNewComment('');
    setNewCommentAuthor('');
    setSelectedTime(null);
  }, [activeProject, activeVersion, newComment, newCommentAuthor, selectedTime, isAuthenticated, user]);

  const handleAddTask = useCallback(() => {
    if (!activeProject || !activeVersion || !newTaskTitle.trim()) return;
    addLocalTask(activeProject.id, activeVersion.id, {
      title: newTaskTitle.trim(),
      timeStartMs: selectedTime ?? undefined,
    });
    const updatedProjects = getLocalProjects();
    setProjects(updatedProjects);
    const updatedProject = updatedProjects.find(p => p.id === activeProject.id);
    if (updatedProject) {
      setActiveProject(updatedProject);
      const updatedVersion = updatedProject.versions.find(v => v.id === activeVersion.id);
      if (updatedVersion) setActiveVersion(updatedVersion);
    }
    setNewTaskTitle('');
    setSelectedTime(null);
  }, [activeProject, activeVersion, newTaskTitle, selectedTime]);

  const handleToggleTask = useCallback((task: LocalTask) => {
    if (!activeProject || !activeVersion) return;
    const newStatus = task.status === 'done' ? 'open' : 'done';
    updateLocalTask(activeProject.id, activeVersion.id, task.id, { status: newStatus });
    const updatedProjects = getLocalProjects();
    setProjects(updatedProjects);
    const updatedProject = updatedProjects.find(p => p.id === activeProject.id);
    if (updatedProject) {
      setActiveProject(updatedProject);
      const updatedVersion = updatedProject.versions.find(v => v.id === activeVersion.id);
      if (updatedVersion) setActiveVersion(updatedVersion);
    }
  }, [activeProject, activeVersion]);

  const handleTimeClick = useCallback((timeMs: number) => {
    setSelectedTime(timeMs);
  }, []);

  const handleUploadAttempt = useCallback(() => {
    if (!isAuthenticated) {
      setShowUpgradePrompt(true);
    }
  }, [isAuthenticated]);

  const formatTime = (ms: number) => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className={`min-h-screen ${morningMode ? 'bg-slate-900 text-slate-100' : 'bg-gray-50'}`}>
      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Morning Mode Toggle */}
        <div className="flex justify-end mb-4">
          <button
            onClick={() => setMorningMode(!morningMode)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              morningMode
                ? 'bg-indigo-600 text-white'
                : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
            }`}
          >
            {morningMode ? '☀️ Morning Mode' : '🌙 Normal Mode'}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sidebar - Projects & Versions */}
          <div className={`lg:col-span-1 space-y-4 ${morningMode ? 'text-slate-100' : ''}`}>
            {/* Create Project */}
            <div className={`p-4 rounded-xl ${morningMode ? 'bg-slate-800' : 'bg-white border border-gray-200'}`}>
              <h3 className={`font-semibold mb-3 ${morningMode ? 'text-slate-100' : 'text-gray-900'}`}>
                Projects
              </h3>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  placeholder="Project name"
                  className={`flex-1 px-3 py-2 text-sm rounded-lg border ${
                    morningMode
                      ? 'bg-slate-700 border-slate-600 text-slate-100 placeholder-slate-400'
                      : 'bg-white border-gray-300'
                  }`}
                  onKeyDown={(e) => e.key === 'Enter' && handleCreateProject()}
                />
                <button
                  onClick={handleCreateProject}
                  className="px-3 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700"
                >
                  +
                </button>
              </div>

              {/* Project List */}
              <div className="mt-3 space-y-1">
                {projects.map((project) => (
                  <button
                    key={project.id}
                    onClick={() => {
                      setActiveProject(project);
                      setActiveVersion(project.versions[project.versions.length - 1] || null);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                      activeProject?.id === project.id
                        ? 'bg-indigo-100 text-indigo-700'
                        : morningMode
                          ? 'hover:bg-slate-700 text-slate-300'
                          : 'hover:bg-gray-100 text-gray-700'
                    }`}
                  >
                    {project.name}
                    <span className={`ml-2 text-xs ${morningMode ? 'text-slate-500' : 'text-gray-400'}`}>
                      ({project.versions.length} versions)
                    </span>
                  </button>
                ))}
                {projects.length === 0 && (
                  <p className={`text-sm ${morningMode ? 'text-slate-400' : 'text-gray-500'}`}>
                    No projects yet. Create one above!
                  </p>
                )}
              </div>
            </div>

            {/* Versions */}
            {activeProject && (
              <div className={`p-4 rounded-xl ${morningMode ? 'bg-slate-800' : 'bg-white border border-gray-200'}`}>
                <h3 className={`font-semibold mb-3 ${morningMode ? 'text-slate-100' : 'text-gray-900'}`}>
                  Versions
                </h3>
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newVersionNotes}
                      onChange={(e) => setNewVersionNotes(e.target.value)}
                      placeholder="Version notes"
                      className={`flex-1 px-3 py-2 text-sm rounded-lg border ${
                        morningMode
                          ? 'bg-slate-700 border-slate-600 text-slate-100 placeholder-slate-400'
                          : 'bg-white border-gray-300'
                      }`}
                      onKeyDown={(e) => e.key === 'Enter' && handleAddVersion()}
                    />
                    <button
                      onClick={handleAddVersion}
                      className="px-3 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700"
                    >
                      +
                    </button>
                  </div>
                  <div className="space-y-1 max-h-48 overflow-y-auto">
                    {activeProject.versions.map((version) => (
                      <button
                        key={version.id}
                        onClick={() => setActiveVersion(version)}
                        className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                          activeVersion?.id === version.id
                            ? 'bg-green-100 text-green-700'
                            : morningMode
                              ? 'hover:bg-slate-700 text-slate-300'
                              : 'hover:bg-gray-100 text-gray-700'
                        }`}
                      >
                        v{version.number}
                        <span className={`block text-xs truncate ${morningMode ? 'text-slate-500' : 'text-gray-500'}`}>
                          {version.notes}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3 space-y-6">
            {/* Waveform Player */}
            <div className={`p-6 rounded-xl ${morningMode ? 'bg-slate-800' : 'bg-white border border-gray-200'}`}>
              <div className="flex items-center justify-between mb-4">
                <h2 className={`text-lg font-semibold ${morningMode ? 'text-slate-100' : 'text-gray-900'}`}>
                  Reference Bounce
                </h2>
                <button
                  onClick={handleUploadAttempt}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700"
                >
                  Upload Audio
                </button>
              </div>
              <WaveformPlayer
                audioUrl={DEMO_AUDIO_URL}
                comments={activeVersion?.comments.map(c => ({
                  id: c.id,
                  body: c.body,
                  authorName: c.authorName,
                  timeStartMs: c.timeStartMs,
                  timeEndMs: c.timeEndMs,
                  createdAt: c.createdAt,
                })) || []}
                onTimeClick={handleTimeClick}
              />
              {selectedTime !== null && (
                <p className={`mt-2 text-sm ${morningMode ? 'text-slate-400' : 'text-gray-500'}`}>
                  Selected time: {formatTime(selectedTime)}
                </p>
              )}
            </div>

            {/* Comments & Tasks */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Comments */}
              <div className={`p-6 rounded-xl ${morningMode ? 'bg-slate-800' : 'bg-white border border-gray-200'}`}>
                <h3 className={`font-semibold mb-4 ${morningMode ? 'text-slate-100' : 'text-gray-900'}`}>
                  Comments
                </h3>
                <div className="space-y-3">
                  {!isAuthenticated && (
                    <input
                      type="text"
                      value={newCommentAuthor}
                      onChange={(e) => setNewCommentAuthor(e.target.value)}
                      placeholder="Your name"
                      className={`w-full px-3 py-2 text-sm rounded-lg border ${
                        morningMode
                          ? 'bg-slate-700 border-slate-600 text-slate-100 placeholder-slate-400'
                          : 'bg-white border-gray-300'
                      }`}
                    />
                  )}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      placeholder={selectedTime !== null ? `Comment at ${formatTime(selectedTime)}` : 'Add comment'}
                      className={`flex-1 px-3 py-2 text-sm rounded-lg border ${
                        morningMode
                          ? 'bg-slate-700 border-slate-600 text-slate-100 placeholder-slate-400'
                          : 'bg-white border-gray-300'
                      }`}
                      onKeyDown={(e) => e.key === 'Enter' && handleAddComment()}
                    />
                    <button
                      onClick={handleAddComment}
                      className="px-3 py-2 bg-amber-500 text-white rounded-lg text-sm font-medium hover:bg-amber-600"
                    >
                      Add
                    </button>
                  </div>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {activeVersion?.comments.map((comment) => (
                      <div
                        key={comment.id}
                        className={`p-3 rounded-lg ${morningMode ? 'bg-slate-700' : 'bg-gray-50'}`}
                      >
                        <div className="flex items-center justify-between">
                          <span className={`text-sm font-medium ${morningMode ? 'text-slate-200' : 'text-gray-900'}`}>
                            {comment.authorName}
                          </span>
                          {comment.timeStartMs !== undefined && (
                            <span className="text-xs text-amber-600 font-mono">
                              @{formatTime(comment.timeStartMs)}
                            </span>
                          )}
                        </div>
                        <p className={`text-sm mt-1 ${morningMode ? 'text-slate-300' : 'text-gray-600'}`}>
                          {comment.body}
                        </p>
                      </div>
                    ))}
                    {(!activeVersion || activeVersion.comments.length === 0) && (
                      <p className={`text-sm ${morningMode ? 'text-slate-400' : 'text-gray-500'}`}>
                        No comments yet
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Tasks */}
              <div className={`p-6 rounded-xl ${morningMode ? 'bg-slate-800' : 'bg-white border border-gray-200'}`}>
                <h3 className={`font-semibold mb-4 ${morningMode ? 'text-slate-100' : 'text-gray-900'}`}>
                  Revision Tasks
                </h3>
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newTaskTitle}
                      onChange={(e) => setNewTaskTitle(e.target.value)}
                      placeholder={selectedTime !== null ? `Task at ${formatTime(selectedTime)}` : 'Add task'}
                      className={`flex-1 px-3 py-2 text-sm rounded-lg border ${
                        morningMode
                          ? 'bg-slate-700 border-slate-600 text-slate-100 placeholder-slate-400'
                          : 'bg-white border-gray-300'
                      }`}
                      onKeyDown={(e) => e.key === 'Enter' && handleAddTask()}
                    />
                    <button
                      onClick={handleAddTask}
                      className="px-3 py-2 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700"
                    >
                      Add
                    </button>
                  </div>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {activeVersion?.tasks.map((task) => (
                      <div
                        key={task.id}
                        className={`p-3 rounded-lg flex items-center gap-3 ${morningMode ? 'bg-slate-700' : 'bg-gray-50'}`}
                      >
                        <button
                          onClick={() => handleToggleTask(task)}
                          className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                            task.status === 'done'
                              ? 'bg-green-500 border-green-500 text-white'
                              : morningMode
                                ? 'border-slate-500'
                                : 'border-gray-300'
                          }`}
                        >
                          {task.status === 'done' && (
                            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                          )}
                        </button>
                        <div className="flex-1">
                          <span className={`text-sm ${
                            task.status === 'done'
                              ? 'line-through text-gray-400'
                              : morningMode
                                ? 'text-slate-200'
                                : 'text-gray-900'
                          }`}>
                            {task.title}
                          </span>
                          {task.timeStartMs !== undefined && (
                            <span className="ml-2 text-xs text-purple-600 font-mono">
                              @{formatTime(task.timeStartMs)}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                    {(!activeVersion || activeVersion.tasks.length === 0) && (
                      <p className={`text-sm ${morningMode ? 'text-slate-400' : 'text-gray-500'}`}>
                        No tasks yet
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Morning Mode Tips */}
            {morningMode && (
              <div className="p-6 rounded-xl bg-indigo-900/50 border border-indigo-700">
                <h3 className="font-semibold text-indigo-200 mb-3">Morning Mode Checklist</h3>
                <ul className="space-y-2 text-sm text-indigo-300">
                  <li className="flex items-center gap-2">
                    <span className="text-indigo-400">☕</span> Review yesterday&apos;s feedback
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-indigo-400">🎧</span> Fresh ears - listen through once
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-indigo-400">📝</span> Note any new issues
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-indigo-400">✅</span> Prioritize revision tasks
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-indigo-400">📤</span> Prepare handoff notes
                  </li>
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Upgrade Prompt Modal */}
      {showUpgradePrompt && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-xl">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Sign in to Upload</h3>
            <p className="text-gray-600 mb-4">
              Create a free account to upload your own stems and bounces, sync across devices, and share review links with collaborators.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowUpgradePrompt(false)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50"
              >
                Continue Demo
              </button>
              <button
                onClick={() => {
                  setShowUpgradePrompt(false);
                  // Trigger sign in from header
                  const signInBtn = document.querySelector('[data-auth-signin]') as HTMLButtonElement;
                  signInBtn?.click();
                }}
                className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700"
              >
                Sign In
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
