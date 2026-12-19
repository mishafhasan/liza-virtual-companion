import { useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { LizaLogo } from '@/components/shared/LizaLogo';
import type { AvatarTracks } from '@/hooks/useHeyGenSession';
import type { EmotionType } from '@/types';

interface VideoAvatarProps {
  tracks?: AvatarTracks | null;
  isConnected: boolean;
  portrait?: string;
  name: string;
  emotion: EmotionType | 'surprised' | 'thinking';
  isListening: boolean;
  onPlaying: () => void;
  onPlaybackError: () => void;
}

export function VideoAvatar({
  tracks, isConnected, portrait, name, emotion, isListening, onPlaying, onPlaybackError,
}: VideoAvatarProps) {
  const video = useRef<HTMLVideoElement>(null);
  const reducedMotion = useReducedMotion();
  const sway = emotion === 'happy' || emotion === 'playful' ? 1.4 : emotion === 'sad' ? 0.4 : 0.7;
  const animated = !reducedMotion && (isListening || emotion === 'surprised');

  useEffect(() => {
    const element = video.current;
    if (!element || !tracks) return;
    let active = true;
    const muted = element.muted;
    tracks.video.attach(element);
    tracks.audio.attach(element);
    element.muted = muted;
    void element.play().catch(() => {
      if (active) onPlaybackError();
    });
    return () => {
      active = false;
      tracks.audio.detach(element);
      tracks.video.detach(element);
    };
  }, [tracks, onPlaybackError]);

  return (
    <>
      {!isConnected && (
        <motion.div
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center bg-card"
          animate={animated ? { scale: [1.02, emotion === 'surprised' ? 1.08 : 1.052, 1.02], rotate: [-sway, sway, -sway] } : { scale: 1, rotate: 0 }}
          transition={animated ? { duration: emotion === 'surprised' ? 1.2 : 5, ease: 'easeInOut',
            repeat: isListening && emotion !== 'surprised' ? Infinity : 0 } : { duration: 0 }}
        >
          {portrait
            ? <img src={portrait} alt="" className="h-full w-full object-cover" />
            : <LizaLogo width={112} height={48} className="max-w-[75%]" />}
        </motion.div>
      )}
      {tracks && (
        <video
          ref={video}
          autoPlay
          playsInline
          muted={!isConnected}
          aria-label={`${name} live avatar`}
          onPlaying={(event) => { if (event.currentTarget.videoWidth > 0) onPlaying(); }}
          onResize={(event) => {
            const element = event.currentTarget;
            if (element.videoWidth > 0 && !element.paused && element.readyState >= 2) onPlaying();
          }}
          onError={onPlaybackError}
          className={`absolute inset-0 h-full w-full object-cover motion-safe:transition-opacity ${isConnected ? 'opacity-100' : 'opacity-0'}`}
        />
      )}
    </>
  );
}
