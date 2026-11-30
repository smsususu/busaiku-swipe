import React, { useRef, useState } from 'react';
import { ProfileCard, SwipeDirection } from '../game/types';
import { PixelPortrait } from './PixelPortrait';

interface SwipeCardProps {
  card: ProfileCard;
  isTop: boolean;
  exitDirection: SwipeDirection | null;
  onSwipe: (direction: SwipeDirection) => void;
  disabled?: boolean;
}

const SWIPE_THRESHOLD_PX = 64;
// A quick flick (short distance but fast) also counts as a swipe, so the
// card responds to natural thumb flicks on phones, not only long drags.
const FLICK_MIN_DISTANCE_PX = 24;
const FLICK_MIN_VELOCITY_PX_PER_MS = 0.45;

export function SwipeCard({
  card,
  isTop,
  exitDirection,
  onSwipe,
  disabled = false,
}: SwipeCardProps) {
  const [drag, setDrag] = useState({ x: 0, y: 0, active: false });
  const startRef = useRef<{ x: number; y: number; pointerId: number } | null>(null);
  // Drag state is mirrored in refs so fast flicks never hit a stale
  // React-state closure between pointerdown and the first pointermove.
  const draggingRef = useRef(false);
  const samplesRef = useRef<{ t: number; x: number }[]>([]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isTop || disabled || exitDirection) return;
    startRef.current = { x: e.clientX, y: e.clientY, pointerId: e.pointerId };
    draggingRef.current = true;
    samplesRef.current = [{ t: performance.now(), x: e.clientX }];
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // capture is best-effort; handlers on the element still receive events
    }
    setDrag({ x: 0, y: 0, active: true });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!startRef.current || !draggingRef.current || exitDirection) return;
    const dx = e.clientX - startRef.current.x;
    const dy = (e.clientY - startRef.current.y) * 0.25;
    const now = performance.now();
    samplesRef.current.push({ t: now, x: e.clientX });
    // Keep roughly the last 120ms of movement for flick velocity.
    while (samplesRef.current.length > 2 && now - samplesRef.current[0].t > 120) {
      samplesRef.current.shift();
    }
    setDrag({ x: dx, y: dy, active: true });
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!startRef.current) return;
    const dx = e.clientX - startRef.current.x;
    try {
      e.currentTarget.releasePointerCapture(startRef.current.pointerId);
    } catch {
      // ignore if already released
    }
    startRef.current = null;
    draggingRef.current = false;

    // Flick velocity from the recent movement samples (px per ms).
    let velocity = 0;
    const samples = samplesRef.current;
    if (samples.length >= 2) {
      const first = samples[0];
      const dt = performance.now() - first.t;
      if (dt > 0) velocity = (e.clientX - first.x) / dt;
    }
    samplesRef.current = [];

    const isDragSwipe = Math.abs(dx) >= SWIPE_THRESHOLD_PX;
    const isFlick =
      Math.abs(dx) >= FLICK_MIN_DISTANCE_PX &&
      Math.abs(velocity) >= FLICK_MIN_VELOCITY_PX_PER_MS &&
      Math.sign(velocity) === Math.sign(dx);

    if (isDragSwipe || isFlick) {
      setDrag({ x: 0, y: 0, active: false });
      onSwipe(dx > 0 ? 'right' : 'left');
    } else {
      setDrag({ x: 0, y: 0, active: false });
    }
  };

  // Compute transform and stamp intensities
  let transform = 'translate3d(0px, 0px, 0px) rotate(0deg)';
  let opacity = 1;
  let likeStampOpacity = 0;
  let eliminateStampOpacity = 0;

  if (!isTop) {
    transform = 'translate3d(0px, 12px, 0px) scale(0.95)';
    opacity = 0.72;
  } else if (exitDirection === 'right') {
    transform = 'translate3d(460px, 28px, 0px) rotate(22deg)';
    opacity = 0;
    likeStampOpacity = 1;
  } else if (exitDirection === 'left') {
    transform = 'translate3d(-460px, 28px, 0px) rotate(-22deg)';
    opacity = 0;
    eliminateStampOpacity = 1;
  } else if (drag.active || drag.x !== 0) {
    const rot = Math.max(-22, Math.min(22, drag.x * 0.065));
    transform = `translate3d(${drag.x}px, ${drag.y}px, 0px) rotate(${rot}deg)`;
    if (drag.x > 14) {
      likeStampOpacity = Math.min(1, (drag.x - 14) / 72);
    } else if (drag.x < -14) {
      eliminateStampOpacity = Math.min(1, (-drag.x - 14) / 72);
    }
  }

  const isGold = card.archetype === 'gold';
  const isCat = card.archetype === 'cat';

  return (
    <div
      data-testid={isTop ? 'active-card' : 'next-card'}
      data-archetype={card.archetype}
      data-answer={card.correctDirection}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      style={{
        transform,
        opacity,
        transition: drag.active
          ? 'none'
          : 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1), opacity 200ms ease-out',
        touchAction: 'none',
      }}
      className={`absolute inset-0 flex flex-col rounded-3xl overflow-hidden select-none ${
        isTop ? 'z-20 cursor-grab active:cursor-grabbing' : 'z-10 pointer-events-none'
      } ${
        isGold
          ? 'bg-gradient-to-b from-amber-50 via-yellow-50 to-white border-2 border-amber-400 shadow-[0_14px_34px_rgba(245,158,11,0.28)]'
          : 'bg-white border border-[#E6DCD7] shadow-[0_12px_30px_rgba(28,25,23,0.10)]'
      }`}
    >
      {/* Portrait area */}
      <div
        className={`relative flex-1 min-h-[216px] flex items-center justify-center overflow-hidden ${
          isGold
            ? 'bg-gradient-to-b from-amber-100 to-amber-50'
            : isCat
              ? 'bg-rose-50/70'
              : 'bg-[#F5F0ED]'
        }`}
      >
        <PixelPortrait
          genes={card.face}
          size={384}
          label={`${card.name}のドット絵プロフィール画像`}
          className="w-[216px] h-[216px] sm:w-[248px] sm:h-[248px] rounded-2xl shadow-sm border border-black/5"
        />

        {/* Dynamic LIKE Stamp */}
        {likeStampOpacity > 0 && (
          <div
            style={{ opacity: likeStampOpacity }}
            className="pointer-events-none absolute top-5 left-5 -rotate-12 border-[3.5px] border-emerald-600 bg-white/95 px-3 py-1.5 rounded-xl shadow-md"
          >
            <div className="font-pixel text-emerald-600 text-xl font-extrabold leading-none tracking-wider">
              LIKE
            </div>
            <div className="text-[11px] font-extrabold text-emerald-700 text-center tracking-widest mt-0.5">
              いいね
            </div>
          </div>
        )}

        {/* Dynamic ELIMINATE Stamp */}
        {eliminateStampOpacity > 0 && (
          <div
            style={{ opacity: eliminateStampOpacity }}
            className="pointer-events-none absolute top-5 right-5 rotate-12 border-[3.5px] border-rose-600 bg-white/95 px-3 py-1.5 rounded-xl shadow-md"
          >
            <div className="font-pixel text-rose-600 text-xl font-extrabold leading-none tracking-wider">
              ELIMINATE
            </div>
            <div className="text-[11px] font-extrabold text-rose-700 text-center tracking-widest mt-0.5">
              弾く
            </div>
          </div>
        )}

        {/* Gold subtle indicator */}
        {isGold && (
          <div className="pointer-events-none absolute bottom-2.5 right-3 font-pixel text-xs font-bold text-amber-800 bg-amber-200/95 px-2.5 py-0.5 rounded-md border border-amber-400">
            GOLD +1000 & +3秒
          </div>
        )}
      </div>

      {/* Profile Copy Area */}
      <div className="shrink-0 px-5 pt-3.5 pb-4 bg-white flex flex-col gap-2">
        {/* Name + Age */}
        <div className="flex items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-2 min-w-0">
            <h2 className="text-[22px] font-extrabold text-[#1C1917] tracking-tight truncate">
              {card.name}
            </h2>
            <span className="font-num text-base font-bold text-[#57534E] shrink-0">
              {card.age}歳
            </span>
          </div>
        </div>

        {/* Clean unboxed metadata (Job · Hobby) */}
        <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[#6B625D] truncate">
          <span className="truncate">{card.occupation}</span>
          <span aria-hidden="true" className="text-[#C7BCB6]">
            ·
          </span>
          <span className="truncate">趣味: {card.hobby}</span>
        </div>

        {/* Decisive One-Liner Comment */}
        <div
          className={`mt-0.5 rounded-2xl px-3.5 py-2.5 border ${
            isGold
              ? 'bg-amber-50/90 border-amber-300'
              : 'bg-[#FAF7F5] border-[#EAE2DE]'
          }`}
        >
          <p className="text-[15px] sm:text-[16px] font-bold leading-snug text-[#1C1917] break-words">
            「{card.comment}」
          </p>
        </div>
      </div>
    </div>
  );
}
