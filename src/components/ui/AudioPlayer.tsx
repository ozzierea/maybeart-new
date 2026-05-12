import React, { useState, useRef, useEffect } from 'react';
import { FiPlay, FiPause, FiVolume2, FiVolumeX } from 'react-icons/fi';
import { MdMusicNote } from 'react-icons/md';

interface AudioPlayerProps {
  src: string;
  title?: string;
  artist?: string;
  compact?: boolean;
}

const formatTime = (seconds: number): string => {
  if (!seconds || isNaN(seconds)) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

const AudioPlayer: React.FC<AudioPlayerProps> = ({ src, title, artist, compact = false }) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.8);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onTimeUpdate = () => setCurrentTime(audio.currentTime);
    const onLoadedMetadata = () => setDuration(audio.duration);
    const onEnded = () => setIsPlaying(false);

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('ended', onEnded);

    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('ended', onEnded);
    };
  }, []);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
    } else {
      audio.play();
    }
    setIsPlaying(!isPlaying);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const audio = audioRef.current;
    if (!audio) return;
    const time = parseFloat(e.target.value);
    audio.currentTime = time;
    setCurrentTime(time);
  };

  const toggleMute = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  const handleVolume = (e: React.ChangeEvent<HTMLInputElement>) => {
    const audio = audioRef.current;
    if (!audio) return;
    const vol = parseFloat(e.target.value);
    audio.volume = vol;
    setVolume(vol);
    if (vol === 0) setIsMuted(true);
    else setIsMuted(false);
  };

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  // Compact mode for gallery cards
  if (compact) {
    return (
      <div className="flex items-center gap-2 p-2 bg-dark/80 backdrop-blur-sm rounded-lg">
        <audio ref={audioRef} src={src} preload="metadata" />
        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            togglePlay();
          }}
          className="w-8 h-8 flex items-center justify-center rounded-full bg-primary text-white hover:bg-primary/80 transition-colors flex-shrink-0"
        >
          {isPlaying ? <FiPause size={14} /> : <FiPlay size={14} className="ml-0.5" />}
        </button>
        <div className="flex-1 min-w-0">
          <div className="w-full h-1 bg-dark-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
        <span className="text-[10px] text-gray flex-shrink-0">{formatTime(currentTime)}</span>
      </div>
    );
  }

  // Full player
  return (
    <div className="bg-dark-100 rounded-xl border border-dark-200 p-4">
      <audio ref={audioRef} src={src} preload="metadata" />

      {/* Title & Artist */}
      {(title || artist) && (
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-primary/20 rounded-lg flex items-center justify-center flex-shrink-0">
            <MdMusicNote className="text-primary text-xl" />
          </div>
          <div className="min-w-0">
            {title && <p className="text-sm font-semibold text-white truncate">{title}</p>}
            {artist && <p className="text-xs text-gray truncate">{artist}</p>}
          </div>
        </div>
      )}

      {/* Progress Bar */}
      <div className="mb-3">
        <input
          type="range"
          name="audioProgress"
          min={0}
          max={duration || 0}
          step={0.1}
          value={currentTime}
          onChange={handleSeek}
          className="w-full h-1.5 bg-dark-200 rounded-full appearance-none cursor-pointer accent-primary"
          style={{
            background: `linear-gradient(to right, var(--color-primary, #8b5cf6) 0%, var(--color-primary, #8b5cf6) ${progress}%, rgba(255,255,255,0.1) ${progress}%, rgba(255,255,255,0.1) 100%)`,
          }}
        />
        <div className="flex justify-between mt-1">
          <span className="text-xs text-gray">{formatTime(currentTime)}</span>
          <span className="text-xs text-gray">{formatTime(duration)}</span>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between">
        <button
          onClick={togglePlay}
          className="w-12 h-12 flex items-center justify-center rounded-full bg-primary text-white hover:bg-primary/80 transition-colors"
        >
          {isPlaying ? <FiPause size={20} /> : <FiPlay size={20} className="ml-0.5" />}
        </button>

        {/* Volume */}
        <div className="flex items-center gap-2">
          <button onClick={toggleMute} className="text-gray hover:text-white transition-colors">
            {isMuted || volume === 0 ? <FiVolumeX size={16} /> : <FiVolume2 size={16} />}
          </button>
          <input
            type="range"
            name="audioVolume"
            min={0}
            max={1}
            step={0.05}
            value={isMuted ? 0 : volume}
            onChange={handleVolume}
            className="w-20 h-1 bg-dark-200 rounded-full appearance-none cursor-pointer accent-primary"
          />
        </div>
      </div>
    </div>
  );
};

export default AudioPlayer;
