'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import dynamic from 'next/dynamic';

// Dynamic import for WaveformPlayer to avoid SSR issues
const WaveformPlayer = dynamic(() => import('@/components/WaveformPlayer'), {
  ssr: false,
  loading: () => (
    <div className="h-20 bg-gray-100 rounded-lg animate-pulse" />
  ),
});

interface ReviewData {
  version: {
    id: string;
    number: number;
    notes: string;
    bounce_path: string | null;
    created_at: string;
    projects: {
      id: string;
      name: string;
    };
  };
  comments: Array<{
    id: string;
    body: string;
    author_name: string;
    time_start_ms: number | null;
    time_end_ms: number | null;
    created_at: string;
  }>;
  tasks: Array<{
    id: string;
    title: string;
    status: string;
    time_start_ms: number | null;
    time_end_ms: number | null;
    created_at: string;
  }>;
  audioUrl: string | null;
  permissions: string;
  showBranding: boolean;
}

const DEMO_AUDIO_URL = '/demo-track.mp3';

export default function PublicReviewPage() {
  const params = useParams();
  const token = params.token as string;

  const [reviewData, setReviewData] = useState<ReviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [newComment, setNewComment] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [selectedTime, setSelectedTime] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function fetchReview() {
      try {
        const res = await fetch(`/api/review/${token}`);
        if (!res.ok) {
          if (res.status === 404) {
            setError('Review link not found or expired');
          } else {
            setError('Failed to load review');
          }
          return;
        }
        const data = await res.json();
        setReviewData(data);
      } catch (e) {
        console.error('Error fetching review:', e);
        // Fallback to demo mode
        setReviewData({
          version: {
            id: 'demo',
            number: 1,
            notes: 'Demo version - Sign in to create real review links',
            bounce_path: null,
            created_at: new Date().toISOString(),
            projects: {
              id: 'demo',
              name: 'Demo Project',
            },
          },
          comments: [
            {
              id: '1',
              body: 'This is a demo comment at 30 seconds',
              author_name: 'Demo User',
              time_start_ms: 30000,
              time_end_ms: null,
              created_at: new Date().toISOString(),
            },
          ],
          tasks: [
            {
              id: '1',
              title: 'Demo task - fix the intro',
              status: 'open',
              time_start_ms: 5000,
              time_end_ms: null,
              created_at: new Date().toISOString(),
            },
          ],
          audioUrl: null,
          permissions: 'view_comment',
          showBranding: true,
        });
      } finally {
        setLoading(false);
      }
    }
    fetchReview();
  }, [token]);

  const handleAddComment = useCallback(async () => {
    if (!reviewData || !newComment.trim() || !authorName.trim()) return;
    if (reviewData.permissions === 'view_only') return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          body: newComment.trim(),
          authorName: authorName.trim(),
          timeStartMs: selectedTime,
        }),
      });

      if (res.ok) {
        const comment = await res.json();
        setReviewData(prev => prev ? {
          ...prev,
          comments: [...prev.comments, comment],
        } : null);
        setNewComment('');
        setSelectedTime(null);
      }
    } catch (e) {
      console.error('Error adding comment:', e);
    } finally {
      setSubmitting(false);
    }
  }, [reviewData, newComment, authorName, selectedTime, token]);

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
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !reviewData) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-white mb-2">
            {error || 'Review not found'}
          </h1>
          <p className="text-slate-400">
            This review link may have expired or been removed.
          </p>
        </div>
      </div>
    );
  }

  const audioUrl = reviewData.audioUrl || DEMO_AUDIO_URL;
  const canComment = reviewData.permissions === 'view_comment';

  return (
    <div className="min-h-screen bg-slate-900 py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-2 text-slate-400 text-sm mb-2">
            <span>Review Link</span>
            <span>•</span>
            <span>v{reviewData.version.number}</span>
          </div>
          <h1 className="text-2xl font-bold text-white">
            {reviewData.version.projects.name}
          </h1>
          {reviewData.version.notes && (
            <p className="text-slate-400 mt-2">{reviewData.version.notes}</p>
          )}
        </div>

        {/* Waveform Player */}
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 mb-6">
          <h2 className="text-lg font-semibold text-white mb-4">Reference Bounce</h2>
          <WaveformPlayer
            audioUrl={audioUrl}
            comments={reviewData.comments.map(c => ({
              id: c.id,
              body: c.body,
              authorName: c.author_name,
              timeStartMs: c.time_start_ms ?? undefined,
              timeEndMs: c.time_end_ms ?? undefined,
              createdAt: c.created_at,
            }))}
            onTimeClick={handleTimeClick}
          />
          {selectedTime !== null && (
            <p className="mt-2 text-sm text-slate-400">
              Selected time: {formatTime(selectedTime)}
            </p>
          )}
        </div>

        {/* Comments & Tasks */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Comments */}
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
            <h3 className="font-semibold text-white mb-4">
              Comments ({reviewData.comments.length})
            </h3>

            {canComment && (
              <div className="space-y-3 mb-4">
                <input
                  type="text"
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="Your name"
                  className="w-full px-3 py-2 text-sm bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400"
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder={selectedTime !== null ? `Comment at ${formatTime(selectedTime)}` : 'Add a comment'}
                    className="flex-1 px-3 py-2 text-sm bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400"
                    onKeyDown={(e) => e.key === 'Enter' && handleAddComment()}
                  />
                  <button
                    onClick={handleAddComment}
                    disabled={submitting || !newComment.trim() || !authorName.trim()}
                    className="px-4 py-2 bg-amber-500 text-white rounded-lg text-sm font-medium hover:bg-amber-600 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {submitting ? '...' : 'Add'}
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-3 max-h-80 overflow-y-auto">
              {reviewData.comments.map((comment) => (
                <div key={comment.id} className="p-3 bg-slate-700/50 rounded-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-white">
                      {comment.author_name}
                    </span>
                    {comment.time_start_ms !== null && (
                      <span className="text-xs text-amber-500 font-mono">
                        @{formatTime(comment.time_start_ms)}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-slate-300 mt-1">{comment.body}</p>
                </div>
              ))}
              {reviewData.comments.length === 0 && (
                <p className="text-sm text-slate-500">No comments yet</p>
              )}
            </div>
          </div>

          {/* Tasks */}
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
            <h3 className="font-semibold text-white mb-4">
              Revision Tasks ({reviewData.tasks.length})
            </h3>

            <div className="space-y-2 max-h-80 overflow-y-auto">
              {reviewData.tasks.map((task) => (
                <div
                  key={task.id}
                  className="p-3 bg-slate-700/50 rounded-lg flex items-center gap-3"
                >
                  <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                    task.status === 'done'
                      ? 'bg-green-500 border-green-500 text-white'
                      : 'border-slate-500'
                  }`}>
                    {task.status === 'done' && (
                      <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    )}
                  </div>
                  <div className="flex-1">
                    <span className={`text-sm ${
                      task.status === 'done' ? 'line-through text-slate-500' : 'text-white'
                    }`}>
                      {task.title}
                    </span>
                    {task.time_start_ms !== null && (
                      <span className="ml-2 text-xs text-purple-400 font-mono">
                        @{formatTime(task.time_start_ms)}
                      </span>
                    )}
                  </div>
                </div>
              ))}
              {reviewData.tasks.length === 0 && (
                <p className="text-sm text-slate-500">No tasks yet</p>
              )}
            </div>
          </div>
        </div>

        {/* Branding */}
        {reviewData.showBranding && (
          <div className="mt-8 text-center">
            <p className="text-xs text-slate-500">
              Powered by{' '}
              <a href="/" className="text-indigo-400 hover:text-indigo-300">
                Session Handoff
              </a>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
