'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import WaveSurfer from 'wavesurfer.js';

interface Comment {
  id: string;
  body: string;
  authorName: string;
  timeStartMs?: number;
  timeEndMs?: number;
  createdAt: string;
}

interface WaveformPlayerProps {
  audioUrl: string;
  comments?: Comment[];
  onTimeClick?: (timeMs: number) => void;
  onRegionSelect?: (startMs: number, endMs: number) => void;
}

export default function WaveformPlayer({
  audioUrl,
  comments = [],
  onTimeClick,
}: WaveformPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const wavesurferRef = useRef<WaveSurfer | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    if (!containerRef.current || !audioUrl) return;

    const wavesurfer = WaveSurfer.create({
      container: containerRef.current,
      waveColor: '#94a3b8',
      progressColor: '#6366f1',
      cursorColor: '#4f46e5',
      barWidth: 2,
      barRadius: 3,
      barGap: 2,
      height: 80,
      normalize: true,
    });

    wavesurfer.load(audioUrl);

    wavesurfer.on('ready', () => {
      setDuration(wavesurfer.getDuration() * 1000);
      setIsReady(true);
    });

    wavesurfer.on('audioprocess', () => {
      setCurrentTime(wavesurfer.getCurrentTime() * 1000);
    });

    wavesurfer.on('play', () => setIsPlaying(true));
    wavesurfer.on('pause', () => setIsPlaying(false));
    wavesurfer.on('finish', () => setIsPlaying(false));

    wavesurfer.on('click', () => {
      const time = wavesurfer.getCurrentTime() * 1000;
      setCurrentTime(time);
      onTimeClick?.(time);
    });

    wavesurferRef.current = wavesurfer;

    return () => {
      wavesurfer.destroy();
    };
  }, [audioUrl, onTimeClick]);

  const formatTime = useCallback((ms: number) => {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }, []);

  const togglePlay = useCallback(() => {
    wavesurferRef.current?.playPause();
  }, []);

  const seekTo = useCallback((timeMs: number) => {
    if (!wavesurferRef.current || !duration) return;
    const progress = timeMs / duration;
    wavesurferRef.current.seekTo(progress);
    setCurrentTime(timeMs);
  }, [duration]);

  const skipBack = useCallback(() => {
    const newTime = Math.max(0, currentTime - 10000);
    seekTo(newTime);
  }, [currentTime, seekTo]);

  const skipForward = useCallback(() => {
    const newTime = Math.min(duration, currentTime + 10000);
    seekTo(newTime);
  }, [currentTime, duration, seekTo]);

  // Get comments at current time
  const activeComments = comments.filter(c => {
    if (c.timeStartMs === undefined) return false;
    const endTime = c.timeEndMs ?? c.timeStartMs;
    return currentTime >= c.timeStartMs && currentTime <= endTime;
  });

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
      {/* Waveform */}
      <div
        ref={containerRef}
        className="w-full mb-4 cursor-pointer"
        style={{ minHeight: '80px' }}
      />

      {/* Comment markers */}
      {isReady && duration > 0 && (
        <div className="relative h-2 bg-gray-100 rounded-full mb-4">
          {comments
            .filter(c => c.timeStartMs !== undefined)
            .map(comment => {
              const left = ((comment.timeStartMs || 0) / duration) * 100;
              const width = comment.timeEndMs
                ? ((comment.timeEndMs - (comment.timeStartMs || 0)) / duration) * 100
                : 0.5;
              return (
                <button
                  key={comment.id}
                  onClick={() => seekTo(comment.timeStartMs || 0)}
                  className="absolute h-full bg-amber-400 hover:bg-amber-500 rounded-full transition-colors"
                  style={{
                    left: `${left}%`,
                    width: `${Math.max(width, 0.5)}%`,
                    minWidth: '4px',
                  }}
                  title={`${comment.authorName}: ${comment.body}`}
                />
              );
            })}
        </div>
      )}

      {/* Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            onClick={skipBack}
            className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
            title="Skip back 10s"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12.066 11.2a1 1 0 000 1.6l5.334 4A1 1 0 0019 16V8a1 1 0 00-1.6-.8l-5.334 4zM4.066 11.2a1 1 0 000 1.6l5.334 4A1 1 0 0011 16V8a1 1 0 00-1.6-.8l-5.334 4z" />
            </svg>
          </button>

          <button
            onClick={togglePlay}
            className="p-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-full transition-colors"
          >
            {isPlaying ? (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            ) : (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            )}
          </button>

          <button
            onClick={skipForward}
            className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
            title="Skip forward 10s"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.933 12.8a1 1 0 000-1.6L6.6 7.2A1 1 0 005 8v8a1 1 0 001.6.8l5.333-4zM19.933 12.8a1 1 0 000-1.6l-5.333-4A1 1 0 0013 8v8a1 1 0 001.6.8l5.333-4z" />
            </svg>
          </button>
        </div>

        <div className="text-sm font-mono text-gray-600">
          {formatTime(currentTime)} / {formatTime(duration)}
        </div>
      </div>

      {/* Active comments display */}
      {activeComments.length > 0 && (
        <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg">
          <div className="text-xs font-medium text-amber-800 mb-1">Comments at this time:</div>
          {activeComments.map(comment => (
            <div key={comment.id} className="text-sm text-amber-900">
              <span className="font-medium">{comment.authorName}:</span> {comment.body}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
