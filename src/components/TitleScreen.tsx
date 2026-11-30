import { useState } from 'react';
import { RefreshCw, Trophy, Volume2, VolumeX } from 'lucide-react';
import { generateFaceGenes } from '../game/rules';
import { Archetype, BestRecord, FaceGenes } from '../game/types';
import { PixelPortrait } from './PixelPortrait';
import { TitleEmblem } from './TitleEmblem';

interface TitleScreenProps {
  bestRecord: BestRecord | null;
  muted: boolean;
  onToggleMute: () => void;
  onStart: () => void;
}

interface SampleSlot {
  archetype: Archetype;
  caption: string;
  genes: FaceGenes;
}

function createSampleFaces(): SampleSlot[] {
  // Pin long hairstyles for the attractive/gold samples so they read
  // clearly as women (short random styles can look male).
  const attractive = generateFaceGenes('attractive', 'female');
  attractive.hairStyleIdx = 0;
  const gold = generateFaceGenes('gold', 'female');
  gold.hairStyleIdx = 1;
  return [
    {
      archetype: 'ugly',
      caption: '残念枠',
      genes: generateFaceGenes('ugly', 'female'),
    },
    {
      archetype: 'attractive',
      caption: '素敵枠',
      genes: attractive,
    },
    {
      archetype: 'cat',
      caption: 'ネコ枠',
      genes: generateFaceGenes('cat', 'cat'),
    },
    {
      archetype: 'gold',
      caption: '黄金枠',
      genes: gold,
    },
  ];
}

export function TitleScreen({
  bestRecord,
  muted,
  onToggleMute,
  onStart,
}: TitleScreenProps) {
  const [samples, setSamples] = useState<SampleSlot[]>(() => createSampleFaces());

  const handleShuffleSamples = () => {
    setSamples(createSampleFaces());
  };

  return (
    <div className="relative h-full w-full flex flex-col justify-between px-5 py-4 sm:py-5 overflow-hidden">
      {/* Top utility row */}
      <div className="flex items-center justify-between shrink-0">
        <span className="text-xs font-bold text-[#78716C]">
          男性向け・架空ドット絵恋活スコアアタック
        </span>
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? '効果音をオンにする' : '効果音をミュートにする'}
          className="w-10 h-10 rounded-xl bg-white border border-[#E6DCD7] flex items-center justify-center text-[#57534E] hover:text-[#1C1917] active:scale-95 transition-transform"
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
      </div>

      {/* Main focal area */}
      <div className="flex-1 flex flex-col items-center justify-center gap-4 min-h-0">
        <TitleEmblem />

        {/* Interactive pixel-art face showcase */}
        <div className="w-full max-w-[360px]">
          <div className="flex items-center justify-between mb-1.5 px-1">
            <span className="text-xs font-bold text-[#6B625D]">
              毎回ランダム生成されるドット絵の顔
            </span>
            <button
              type="button"
              onClick={handleShuffleSamples}
              aria-label="顔のサンプルをシャッフル"
              className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 hover:text-rose-700 py-1 px-2 rounded-lg hover:bg-rose-50 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>別の顔</span>
            </button>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {samples.map((slot) => (
              <div
                key={slot.genes.seed}
                className={`rounded-2xl p-1.5 border flex flex-col items-center gap-1 ${
                  slot.archetype === 'gold'
                    ? 'bg-amber-50 border-amber-300'
                    : 'bg-white border-[#EAE2DE]'
                }`}
              >
                <PixelPortrait
                  genes={slot.genes}
                  size={192}
                  label={`${slot.caption}のドット絵サンプル`}
                  className="w-full aspect-square rounded-xl"
                />
                <span className="text-[11px] font-bold text-[#57534E] whitespace-nowrap">
                  {slot.caption}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 3-step How to Play */}
        <div className="w-full max-w-[360px] bg-white rounded-2xl border border-[#EAE2DE] px-4 py-3 shadow-xs">
          <h2 className="text-xs font-extrabold text-[#78716C] tracking-wider mb-2">
            遊び方（3ステップ）
          </h2>
          <ol className="space-y-1.5 text-[13px] font-bold text-[#292524]">
            <li className="flex items-start gap-2">
              <span className="font-num text-xs font-extrabold text-rose-600 mt-0.5 shrink-0">
                01.
              </span>
              <span>
                ダメな相手は<strong className="text-slate-800">左へ弾く（✕）</strong>、いい相手は
                <strong className="text-rose-600">右でいいね（♥）</strong>
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-num text-xs font-extrabold text-rose-600 mt-0.5 shrink-0">
                02.
              </span>
              <span>
                顔に騙されるな！<strong className="text-[#1C1917]">一言コメント</strong>で地雷・隠れ逸材・女装男子を見抜け
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-num text-xs font-extrabold text-rose-600 mt-0.5 shrink-0">
                03.
              </span>
              <span>
                10コンボで<strong className="text-amber-600">フィーバー2倍</strong>！ネコを弾くと実況が激怒するぞ
              </span>
            </li>
          </ol>
        </div>

        {/* High Score Bar */}
        <div
          data-testid="title-best-record"
          className="w-full max-w-[360px] flex items-center justify-between px-4 py-2.5 rounded-2xl bg-[#F5F0ED] border border-[#E6DCD7]"
        >
          <div className="flex items-center gap-2 text-xs font-bold text-[#57534E]">
            <Trophy className="w-4 h-4 text-amber-600 shrink-0" />
            <span>ハイスコア</span>
          </div>
          {bestRecord ? (
            <div className="flex items-baseline gap-2">
              <span className="font-num text-base font-extrabold text-[#1C1917]">
                {bestRecord.highScore.toLocaleString('ja-JP')}点
              </span>
              <span className="text-xs font-extrabold text-rose-600">
                ランク{bestRecord.rankId}「{bestRecord.rankTitle}」
              </span>
            </div>
          ) : (
            <span className="text-xs font-bold text-[#78716C]">まだ記録なし</span>
          )}
        </div>
      </div>

      {/* Primary Start CTA + flat control hint */}
      <div className="shrink-0 w-full max-w-[360px] mx-auto flex flex-col items-center gap-2 pt-2">
        <button
          type="button"
          data-start="true"
          onClick={onStart}
          className="w-full min-h-[54px] rounded-2xl bg-[#F43F5E] hover:bg-[#E11D48] active:scale-[0.98] text-white font-pixel text-xl font-extrabold tracking-widest shadow-[0_6px_0_#BE123C] active:shadow-[0_2px_0_#BE123C] active:translate-y-1 transition-all whitespace-nowrap cursor-pointer"
        >
          スタート
        </button>
        <p className="text-[11px] font-bold text-[#78716C] text-center whitespace-nowrap">
          スワイプ / ボタン / キーボード ← → で判定 · Enter で開始
        </p>
      </div>
    </div>
  );
}
