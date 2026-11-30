import { useEffect, useRef } from 'react';
import { renderPortraitToCanvas } from '../game/pixelArt';
import { FaceGenes } from '../game/types';

interface PixelPortraitProps {
  genes: FaceGenes;
  size?: number;
  className?: string;
  label?: string;
}

export function PixelPortrait({
  genes,
  size = 192,
  className = '',
  label,
}: PixelPortraitProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderPortraitToCanvas(canvas, genes, 0);

    // Subtle sparkle tick for golden & cat portraits
    if (genes.visualTier !== 'gold' && genes.visualTier !== 'cat') return;
    let tick = 0;
    const id = window.setInterval(() => {
      tick = (tick + 1) % 2;
      if (canvasRef.current) {
        renderPortraitToCanvas(canvasRef.current, genes, tick);
      }
    }, 520);

    return () => window.clearInterval(id);
  }, [genes]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      role="img"
      aria-label={label ?? 'プロフィール顔ドット絵'}
      className={`pixelated block ${className}`}
    />
  );
}
