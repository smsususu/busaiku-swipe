import { RotateCcw, Share2 } from 'lucide-react';
import { RANKS } from '../game/data';
import { buildIncidentLine, buildXShareUrl, getRankForScore } from '../game/rules';
import { BestRecord, RunStats } from '../game/types';

interface ResultScreenProps {
  stats: RunStats;
  bestRecord: BestRecord | null;
  onRestart: () => void;
  onTitle: () => void;
}

export function ResultScreen({
  stats,
  bestRecord,
  onRestart,
  onTitle,
}: ResultScreenProps) {
  const rank = getRankForScore(stats.score);
  const nextRank = [...RANKS]
    .filter((r) => r.minScore > stats.score)
    .sort((a, b) => a.minScore - b.minScore)[0];
  const pointsToNext = nextRank ? nextRank.minScore - stats.score : 0;
  const nextProgress = nextRank
    ? Math.min(
        100,
        Math.max(
          0,
          ((stats.score - rank.minScore) /
            (nextRank.minScore - rank.minScore)) *
            100
        )
      )
    : 100;
  const accuracy =
    stats.totalJudged > 0
      ? Math.round((stats.correctCount / stats.totalJudged) * 100)
      : 0;
  const incident = buildIncidentLine(stats.incidents);
  const xShareUrl = buildXShareUrl(stats.score, rank, incident);

  return (
    <div
      data-testid="result-screen"
      className="h-full w-full flex flex-col justify-between px-5 py-4 sm:py-5 overflow-hidden"
    >
      {/* Top reason header */}
      <div className="shrink-0 text-center">
        <p className="font-pixel text-sm font-extrabold tracking-widest text-rose-600">
          {stats.gameOverReason === 'timeup' ? 'TIME UP!' : 'HEART BREAK!'}
        </p>
        <h1 className="text-xl font-extrabold text-[#1C1917] mt-0.5">
          判定結果レポート
        </h1>
      </div>

      {/* Main result card */}
      <div className="flex-1 flex flex-col items-center justify-center gap-3 min-h-0 w-full max-w-[380px] mx-auto">
        {/* Rank & Score Spotlight */}
        <div className="w-full rounded-3xl bg-white border-2 border-[#1C1917] px-5 py-4 shadow-sm flex flex-col items-center text-center gap-2">
          <div className="flex items-center gap-3">
            <div
              style={{ borderColor: rank.accentColor, color: rank.accentColor }}
              className="w-16 h-16 rounded-2xl border-[3.5px] bg-[#FAF7F5] flex items-center justify-center font-pixel text-4xl font-extrabold shrink-0"
              data-testid="result-rank-id"
            >
              {rank.id}
            </div>
            <div className="text-left">
              <div className="flex items-center gap-2">
                <span
                  data-testid="result-rank-title"
                  className="text-lg font-extrabold text-[#1C1917]"
                >
                  {rank.title}
                </span>
                {stats.isNewRecord && (
                  <span className="font-pixel text-[11px] font-bold text-amber-700 bg-amber-100 px-1.5 py-0.5 rounded">
                    NEW BEST
                  </span>
                )}
              </div>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span
                  data-testid="result-score"
                  className="font-num text-3xl font-extrabold text-[#1C1917]"
                >
                  {stats.score.toLocaleString('ja-JP')}
                </span>
                <span className="text-xs font-bold text-[#78716C]">点</span>
              </div>
            </div>
          </div>

          <p className="text-[13px] font-bold text-[#44403C] bg-[#FAF7F5] rounded-xl px-3 py-2 w-full leading-snug">
            {rank.comment}
          </p>

          {incident && (
            <p
              data-testid="result-incident"
              className="rounded-full bg-rose-100 px-3 py-1 text-[11px] font-black text-rose-700"
            >
              今回の珍事件：{incident}
            </p>
          )}

          {nextRank && (
            <div className="w-full" data-testid="next-rank-hint">
              <div className="flex items-baseline justify-between text-xs font-bold">
                <span className="text-[#57534E]">
                  次のランク「{nextRank.title}」まで
                </span>
                <span className="text-rose-600">
                  あと{' '}
                  <span className="font-num text-sm">
                    {pointsToNext.toLocaleString('ja-JP')}
                  </span>{' '}
                  点
                </span>
              </div>
              <div className="mt-1 h-2 rounded-full bg-[#F1E7E2] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#F43F5E] transition-all"
                  style={{ width: `${nextProgress}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Required 5 Stats Grid */}
        <div className="w-full grid grid-cols-3 gap-2">
          <div className="rounded-2xl bg-white border border-[#EAE2DE] px-2.5 py-2.5 text-center">
            <div className="text-[11px] font-bold text-[#78716C]">判定総数</div>
            <div
              data-testid="stat-total"
              className="font-num text-xl font-extrabold text-[#1C1917] mt-0.5"
            >
              {stats.totalJudged}
            </div>
          </div>
          <div className="rounded-2xl bg-white border border-[#EAE2DE] px-2.5 py-2.5 text-center">
            <div className="text-[11px] font-bold text-[#78716C]">正解率</div>
            <div
              data-testid="stat-accuracy"
              className="font-num text-xl font-extrabold text-emerald-700 mt-0.5"
            >
              {accuracy}%
            </div>
          </div>
          <div className="rounded-2xl bg-white border border-[#EAE2DE] px-2.5 py-2.5 text-center">
            <div className="text-[11px] font-bold text-[#78716C]">最大コンボ</div>
            <div
              data-testid="stat-max-combo"
              className="font-num text-xl font-extrabold text-amber-600 mt-0.5"
            >
              {stats.maxCombo}
            </div>
          </div>
        </div>

        <div className="w-full grid grid-cols-2 gap-2">
          <div className="rounded-2xl bg-white border border-[#EAE2DE] px-3 py-2.5 flex items-center justify-between">
            <span className="text-xs font-bold text-[#57534E]">正しく弾いた数</span>
            <span
              data-testid="stat-eliminated"
              className="font-num text-lg font-extrabold text-slate-800"
            >
              {stats.correctlyEliminated}
            </span>
          </div>
          <div className="rounded-2xl bg-white border border-[#EAE2DE] px-3 py-2.5 flex items-center justify-between">
            <span className="text-xs font-bold text-[#57534E]">マッチ数</span>
            <span
              data-testid="stat-matched"
              className="font-num text-lg font-extrabold text-rose-600"
            >
              {stats.matchedCount}
            </span>
          </div>
        </div>

        {bestRecord && (
          <div className="text-xs font-bold text-[#78716C]">
            自己ベスト: <span className="font-num text-[#1C1917]">{bestRecord.highScore.toLocaleString('ja-JP')}点</span>（ランク{bestRecord.rankId}「{bestRecord.rankTitle}」）
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="shrink-0 w-full max-w-[380px] mx-auto flex flex-col gap-2 pt-2">
        <button
          type="button"
          data-start="true"
          onClick={onRestart}
          className="w-full min-h-[52px] rounded-2xl bg-[#F43F5E] hover:bg-[#E11D48] active:scale-[0.98] text-white font-pixel text-lg font-extrabold tracking-wider shadow-[0_5px_0_#BE123C] active:translate-y-0.5 transition-all flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
        >
          <RotateCcw className="w-5 h-5" />
          <span>もう一度遊ぶ</span>
        </button>

        <div className="grid grid-cols-2 gap-2">
          <a
            href={xShareUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="x-share-link"
            className="min-h-[46px] rounded-2xl bg-[#1C1917] hover:bg-[#292524] active:scale-[0.98] text-white font-bold text-sm flex items-center justify-center gap-1.5 transition-transform whitespace-nowrap"
          >
            <Share2 className="w-4 h-4" />
            <span>結果をXで共有</span>
          </a>
          <button
            type="button"
            onClick={onTitle}
            className="min-h-[46px] rounded-2xl bg-white hover:bg-[#F5F0ED] border border-[#E6DCD7] text-[#44403C] font-bold text-sm flex items-center justify-center transition-colors whitespace-nowrap cursor-pointer"
          >
            タイトルへ
          </button>
        </div>
      </div>
    </div>
  );
}
