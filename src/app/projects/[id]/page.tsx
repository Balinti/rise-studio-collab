'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/components/AuthProvider';
import WaveformPlayer from '@/components/WaveformPlayer';
import {
  getLocalProject,
  addLocalVersion,
  addLocalComment,
  addLocalTask,
  updateLocalTask,
  LocalProject,
  LocalVersion,
  LocalTask,
} from '@/lib/localStore';

const DEMO_AUDIO_URL = '/demo-track.mp3';

export default function ProjectDetailPage() {
  const params = useParams();
  const { user, isAuthenticated } = useAuth();
  const [project, setProject] = useState<LocalProject | null>(null);
  const [activeVersion, setActiveVersion] = useState<LocalVersion | null>(null);
  const [loading, setLoading] = useState(true);
  const [newVersionNotes, setNewVersionNotes] = useState('');
  const [newComment, setNewComment] = useState('');
  const [newCommentAuthor, setNewCommentAuthor] = useState('');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [selectedTime, setSelectedTime] = useState<number | null>(null);

  useEffect(() => {
    const projectId = params.id as string;
    const localProject = getLocalProject(projectId);

    if (localProject) {
      setProject(localProject);
      if (localProject.versions.length > 0) {
        setActiveVersion(localProject.versions[localProject.versions.length - 1]);
      }
    }
    setLoading(false);
  }, [params.id]);

  const refreshProject = useCallback(() => {
    const projectId = params.id as string;
    const localProject = getLocalProject(projectId);
    if (localProject) {
      setProject(localProject);
      if (activeVersion) {
        const updatedVersion = localProject.versions.find(v => v.id === activeVersion.id);
        if (updatedVersion) setActiveVersion(updatedVersion);
      }
    }
  }, [params.id, activeVersion]);

  const handleAddVersion = useCallback(() => {
    if (!project || !newVersionNotes.trim()) return;
    const version = addLocalVersion(project.id, newVersionNotes.trim());
    if (version) {
      refreshProject();
      setActiveVersion(version);
    }
    setNewVersionNotes('');
  }, [project, newVersionNotes, refreshProject]);

  const handleAddComment = useCallback(() => {
    if (!project || !activeVersion || !newComment.trim()) return;
    const authorName = isAuthenticated ? user?.email || 'User' : newCommentAuthor || 'Anonymous';
    addLocalComment(project.id, activeVersion.id, {
      authorName,
      body: newComment.trim(),
      timeStartMs: selectedTime ?? undefined,
    });
    refreshProject();
    setNewComment('');
    setNewCommentAuthor('');
    setSelectedTime(null);
  }, [project, activeVersion, newComment, newCommentAuthor, selectedTime, isAuthenticated, user, refreshProject]);

  const handleAddTask = useCallback(() => {
    if (!project || !activeVersion || !newTaskTitle.trim()) return;
    addLocalTask(project.id, activeVersion.id, {
      title: newTaskTitle.trim(),
      timeStartMs: selectedTime ?? undefined,
    });
    refreshProject();
    setNewTaskTitle('');
    setSelectedTime(null);
  }, [project, activeVersion, newTaskTitle, selectedTime, refreshProject]);

  const handleToggleTask = useCallback((task: LocalTask) => {
    if (!project || !activeVersion) return;
    const newStatus = task.status === 'done' ? 'open' : 'done';
    updateLocalTask(project.id, activeVersion.id, task.id, { status: newStatus });
    refreshProject();
  }, [project, activeVersion, refreshProject]);

  const handleTimeClick = useCallback((timeMs: number) => {
    setSelectedTime(timeMs);
  }, []);

  const formatTime = (ms: number) => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Project not found</h1>
          <p className="text-gray-600 mb-4">This project doesn&apos;t exist or has been deleted.</p>
          <Link href="/projects" className="text-indigo-600 hover:text-indigo-700">
            ← Back to projects
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        {/* Header */}
        <div className="mb-8">
          <Link href="/projects" className="text-sm text-gray-500 hover:text-gray-700 mb-2 inline-block">
            ← Back to projects
          </Link>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{project.name}</h1>
              <p className="text-gray-600 mt-1">
                {project.versions.length} version{project.versions.length !== 1 ? 's' : ''}
              </p>
            </div>
            {!isAuthenticated && (
              <span className="px-3 py-1 bg-amber-100 text-amber-700 rounded-full text-sm">
                Local Project
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sidebar - Versions */}
          <div className="lg:col-span-1">
            <div className="bg-white border border-gray-200 rounded-xl p-4">
              <h3 className="font-semibold text-gray-900 mb-3">Versions</h3>

              <div className="flex gap-2 mb-3">
                <input
                  type="text"
                  value={newVersionNotes}
                  onChange={(e) => setNewVersionNotes(e.target.value)}
                  placeholder="Version notes"
                  className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg"
                  onKeyDown={(e) => e.key === 'Enter' && handleAddVersion()}
                />
                <button
                  onClick={handleAddVersion}
                  className="px-3 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700"
                >
                  +
                </button>
              </div>

              <div className="space-y-1 max-h-96 overflow-y-auto">
                {project.versions.map((version) => (
                  <button
                    key={version.id}
                    onClick={() => setActiveVersion(version)}
                    className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                      activeVersion?.id === version.id
                        ? 'bg-indigo-100 text-indigo-700'
                        : 'hover:bg-gray-100 text-gray-700'
                    }`}
                  >
                    <span className="font-medium">v{version.number}</span>
                    <span className="block text-xs text-gray-500 truncate mt-0.5">
                      {version.notes || 'No notes'}
                    </span>
                  </button>
                ))}
                {project.versions.length === 0 && (
                  <p className="text-sm text-gray-500 py-2">No versions yet</p>
                )}
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3 space-y-6">
            {activeVersion ? (
              <>
                {/* Version Info */}
                <div className="bg-white border border-gray-200 rounded-xl p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-lg font-semibold text-gray-900">
                        Version {activeVersion.number}
                      </h2>
                      <p className="text-sm text-gray-600 mt-1">{activeVersion.notes}</p>
                    </div>
                    <div className="text-sm text-gray-500">
                      {new Date(activeVersion.createdAt).toLocaleString()}
                    </div>
                  </div>
                </div>

                {/* Waveform Player */}
                <div className="bg-white border border-gray-200 rounded-xl p-4">
                  <h3 className="font-semibold text-gray-900 mb-3">Reference Bounce</h3>
                  <WaveformPlayer
                    audioUrl={DEMO_AUDIO_URL}
                    comments={activeVersion.comments.map(c => ({
                      id: c.id,
                      body: c.body,
                      authorName: c.authorName,
                      timeStartMs: c.timeStartMs,
                      timeEndMs: c.timeEndMs,
                      createdAt: c.createdAt,
                    }))}
                    onTimeClick={handleTimeClick}
                  />
                  {selectedTime !== null && (
                    <p className="mt-2 text-sm text-gray-500">
                      Selected time: {formatTime(selectedTime)}
                    </p>
                  )}
                </div>

                {/* Comments & Tasks */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Comments */}
                  <div className="bg-white border border-gray-200 rounded-xl p-4">
                    <h3 className="font-semibold text-gray-900 mb-3">Comments</h3>
                    <div className="space-y-3">
                      {!isAuthenticated && (
                        <input
                          type="text"
                          value={newCommentAuthor}
                          onChange={(e) => setNewCommentAuthor(e.target.value)}
                          placeholder="Your name"
                          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
                        />
                      )}
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={newComment}
                          onChange={(e) => setNewComment(e.target.value)}
                          placeholder={selectedTime !== null ? `Comment at ${formatTime(selectedTime)}` : 'Add comment'}
                          className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg"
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
                        {activeVersion.comments.map((comment) => (
                          <div key={comment.id} className="p-3 bg-gray-50 rounded-lg">
                            <div className="flex items-center justify-between">
                              <span className="text-sm font-medium text-gray-900">
                                {comment.authorName}
                              </span>
                              {comment.timeStartMs !== undefined && (
                                <span className="text-xs text-amber-600 font-mono">
                                  @{formatTime(comment.timeStartMs)}
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-gray-600 mt-1">{comment.body}</p>
                          </div>
                        ))}
                        {activeVersion.comments.length === 0 && (
                          <p className="text-sm text-gray-500">No comments yet</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Tasks */}
                  <div className="bg-white border border-gray-200 rounded-xl p-4">
                    <h3 className="font-semibold text-gray-900 mb-3">Revision Tasks</h3>
                    <div className="space-y-3">
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={newTaskTitle}
                          onChange={(e) => setNewTaskTitle(e.target.value)}
                          placeholder={selectedTime !== null ? `Task at ${formatTime(selectedTime)}` : 'Add task'}
                          className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg"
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
                        {activeVersion.tasks.map((task) => (
                          <div
                            key={task.id}
                            className="p-3 bg-gray-50 rounded-lg flex items-center gap-3"
                          >
                            <button
                              onClick={() => handleToggleTask(task)}
                              className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                                task.status === 'done'
                                  ? 'bg-green-500 border-green-500 text-white'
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
                                task.status === 'done' ? 'line-through text-gray-400' : 'text-gray-900'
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
                        {activeVersion.tasks.length === 0 && (
                          <p className="text-sm text-gray-500">No tasks yet</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="bg-white border border-gray-200 rounded-xl p-8 text-center">
                <p className="text-gray-600">
                  No versions yet. Add a version to start reviewing.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
