import React, { useEffect, useRef, useState } from 'react';
import { CareerEra } from '../../types/career';
import {
  getConferenceEmblemCanvas,
  preloadConferenceEmblems,
  resolveConferenceKey,
  subscribeConferenceEmblems,
} from '../../engine/conferenceEmblems';

interface ConferenceEmblemProps {
  conference?: string;
  era?: CareerEra | string;
  subdivision?: string;
  size?: number;
  className?: string;
}

export const ConferenceEmblem: React.FC<ConferenceEmblemProps> = ({
  conference,
  era,
  subdivision,
  size = 24,
  className = '',
}) => {
  const [tick, setTick] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const key = resolveConferenceKey(conference, era, subdivision);

  useEffect(() => {
    preloadConferenceEmblems();
    return subscribeConferenceEmblems(() => setTick((t) => t + 1));
  }, []);

  useEffect(() => {
    const target = canvasRef.current;
    if (!target) return;
    const ctx = target.getContext('2d');
    if (!ctx) return;
    const src = getConferenceEmblemCanvas(conference, era, subdivision);
    ctx.clearRect(0, 0, target.width, target.height);
    ctx.imageSmoothingEnabled = false;
    if (src) {
      ctx.drawImage(src, 0, 0, target.width, target.height);
    }
  }, [conference, era, subdivision, key, tick]);

  return (
    <canvas
      ref={canvasRef}
      width={64}
      height={64}
      style={{ width: size, height: size }}
      className={`pixelated shrink-0 inline-block align-middle drop-shadow-[1px_1px_0_rgba(0,0,0,0.85)] ${className}`}
      aria-label={`${conference || key} conference emblem`}
      title={conference || key}
    />
  );
};
