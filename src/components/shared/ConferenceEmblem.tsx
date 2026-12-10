import React, { useEffect, useRef } from 'react';
import { CareerEra } from '../../types/career';
import { getConferenceEmblemCanvas } from '../../engine/conferenceEmblems';

interface ConferenceEmblemProps {
  conference: string;
  era?: CareerEra;
  subdivision?: string;
  size?: number;
  className?: string;
}

export const ConferenceEmblem: React.FC<ConferenceEmblemProps> = ({
  conference,
  era,
  subdivision,
  size = 20,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const target = canvasRef.current;
    if (!target) return;
    const ctx = target.getContext('2d');
    if (!ctx) return;
    const src = getConferenceEmblemCanvas(conference, era, subdivision);
    ctx.clearRect(0, 0, target.width, target.height);
    if (src) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(src, 0, 0, target.width, target.height);
    }
  }, [conference, era, subdivision]);

  return (
    <canvas
      ref={canvasRef}
      width={32}
      height={32}
      style={{ width: size, height: size, imageRendering: 'pixelated' }}
      className={`inline-block shrink-0 ${className}`}
      aria-label={`${conference} emblem`}
    />
  );
};
