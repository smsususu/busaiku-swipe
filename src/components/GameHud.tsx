import React from 'react';
import { Pause, Volume2, VolumeX } from 'lucide-react';
import { FEVER_DURATION_SEC, GAME_DURATION_SEC } from '../game/rules';
import { HeartIcons } from './HeartIcons';

interface GameHudProps {
  score: number;
  combo: number;
  comboMultiplier: number;
  hearts: number;
  justDamagedHeart: number | null;
  timeDisplay: number;
  timeBarRef: React.RefObject<HTMLDivElement | null>;
  timeGhostRef: React.RefObject<HTMLDivElement | null>;
  feverRemaining: number;
  commentary: string;
  commentaryTone: 'neutral' | 'good' | 'great' | 'bad';
  commentaryKey: number;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
}

export function GameHud({
  score,
  combo,
  comboMultiplier,
  hearts,
  justDamagedHeart,
  timeDisplay,
  timeBarRef,
  timeGhostRef,
  feverRemaining,
  commentary,
  commentaryTone,
  commentaryKey,
  muted,
  onToggleMute,
  onPause,
}: GameHudProps) {
  const isFever = feverRemaining > 0;
  const isLowTime = timeDisplay <= 10;

  const commentaryStyle =
    commentaryTone === 'great'
      ? 'bg-amber-50 border-amber-300 text-amber-950'
      : commentaryTone === 'good'
        ? 'bg-emerald-50/90 border-emerald-200 text-emerald-950'
        : commentaryTone === 'bad'
          ? 'bg-rose-50 border-rose-300 text-rose-950'
          : 'bg-white border-[#EAE2DE] text-[#1C1917]';

  return (
    <div className="shrink-0 w-full flex flex-col gap-2 px-3.5 pt-2.5 pb-1">
      {/* Row 1: Score / Combo / Hearts / Utility Buttons */}
      <div className="flex items-center justify-between gap-2">
        {/* Score + Combo */}
        <div className="flex items-baseline gap-2.5 min-w-0">
          <div className="flex flex-col leading-none">
            <span className="text-[10px] font-bold tracking-wider text-[#78716C]">
              SCORE
            </span>
            <span
              data-testid="hud-score"
              className="font-num text-[24px] sm:text-[26px] font-extrabold text-[#1C1917] leading-tight"
            >
              {score.toLocaleString('ja-JP')}
            </span>
          </div>

          <div
            data-testid="hud-combo"
            className={`flex flex-col leading-none pl-2 border-l border-[#E6DCD7] ${
              isFever ? 'text-amber-600' : combo >= 5 ? 'text-rose-600' : 'text-[#57534E]'
            }`}
          >
            <span className="text-[10px] font-bold tracking-wider">
              COMBO {comboMultiplier > 1 ? `×${comboMultiplier.toFixed(1)}` : ''}
            </span>
            <span className="font-num text-[18px] font-extrabold leading-tight">
              {combo}
              {isFever && (
                <span className="ml-1 font-pixel text-[11px] text-amber-600">
                  ×2
                </span>
              )}
            </span>
          </div>
        </div>

        {/* Hearts + Utility Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <HeartIcons hearts={hearts} justDamagedIndex={justDamagedHeart} />

          <div className="flex items-center gap-1 pl-1">
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              tabIndex={-1}
              aria-label={muted ? '効果音をオンにする' : '効果音をミュートにする'}
              className="w-9 h-9 rounded-xl bg-white border border-[#E6DCD7] flex items-center justify-center text-[#57534E] hover:text-[#1C1917] hover:bg-[#F5F0ED] active:scale-95 transition-transform"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              tabIndex={-1}
              aria-label="一時停止"
              className="w-9 h-9 rounded-xl bg-white border border-[#E6DCD7] flex items-center justify-center text-[#57534E] hover:text-[#1C1917] hover:bg-[#F5F0ED] active:scale-95 transition-transform"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Row 2: Remaining Time Bar (+ Fever Bar when active) */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1 h-3 rounded-full bg-[#EAE2DE] overflow-hidden">
          {/* Delayed trailing ghost drain bar */}
          <div
            ref={timeGhostRef}
            style={{
              width: `${Math.min(100, (timeDisplay / GAME_DURATION_SEC) * 100)}%`,
            }}
            className="absolute inset-y-0 left-0 bg-rose-300 transition-[width] duration-500 ease-out"
          />
          {/* Live bar mutated directly in rAF */}
          <div
            ref={timeBarRef}
            style={{
              width: `${Math.min(100, (timeDisplay / GAME_DURATION_SEC) * 100)}%`,
            }}
            className={`absolute inset-y-0 left-0 rounded-full transition-colors ${
              isFever
                ? 'bg-amber-500'
                : isLowTime
                  ? 'bg-rose-600'
                  : 'bg-[#F43F5E]'
            }`}
          />
        </div>
        <span
          data-testid="hud-time"
          className={`font-num text-[14px] font-extrabold w-11 text-right shrink-0 ${
            isLowTime ? 'text-rose-600' : 'text-[#44403C]'
          }`}
        >
          {Math.ceil(timeDisplay)}秒
        </span>
      </div>

      {/* Fever Active Indicator Strip */}
      {isFever && (
        <div
          data-testid="fever-banner"
          className="flex items-center justify-between gap-2 px-3 py-1 rounded-xl bg-amber-400 text-amber-950 shadow-sm"
        >
          <span className="font-pixel text-xs font-extrabold tracking-wider">
            FEVER TIME! 得点2倍中
          </span>
          <div className="flex items-center gap-1.5">
            <div className="w-16 h-1.5 rounded-full bg-amber-950/20 overflow-hidden">
              <div
                style={{
                  width: `${Math.max(0, Math.min(100, (feverRemaining / FEVER_DURATION_SEC) * 100))}%`,
                }}
                className="h-full bg-white rounded-full"
              />
            </div>
            <span className="font-num text-xs font-extrabold">
              {feverRemaining.toFixed(1)}s
            </span>
          </div>
        </div>
      )}

      {/* Row 3: Live Commentary Ticker (実況欄) */}
      <div
        key={commentaryKey}
        data-testid="commentary-bar"
        aria-live="polite"
        className={`animate-commentary min-h-[40px] px-3 py-1.5 rounded-2xl border flex items-center gap-2 ${commentaryStyle}`}
      >
        <span className="font-pixel text-[11px] font-bold shrink-0 text-rose-600">
          実況
        </span>
        <p className="text-[13px] font-bold leading-snug line-clamp-2">
          {commentary}
        </p>
      </div>
    </div>
  );
}
