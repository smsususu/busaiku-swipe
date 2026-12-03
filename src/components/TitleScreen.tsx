import { useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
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
  const [samples] = useState<SampleSlot[]>(() => createSampleFaces());

  return (
    <div className="relative h-full w-full flex flex-col px-5 py-4 sm:py-5 overflow-hidden">
      {/* Mute only, top-right */}
      <div className="flex items-center justify-end shrink-0">
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? '効果音をオンにする' : '効果音をミュートにする'}
          className="w-10 h-10 rounded-xl bg-white border border-[#E6DCD7] flex items-center justify-center text-[#57534E] hover:text-[#1C1917] active:scale-95 transition-transform"
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
      </div>

      {/* Logo + one-line rule + faces */}
      <div className="flex-1 flex flex-col items-center justify-center gap-5 min-h-0">
        <TitleEmblem />

        <p className="text-[13px] font-bold text-[#57534E] text-center leading-relaxed">
          ダメな相手は左へ弾く、いい相手は右でいいね。
          <br />
          顔に騙されず、一言コメントで見抜く60秒勝負。
        </p>

        <div className="grid grid-cols-4 gap-2 w-full max-w-[320px]">
          {samples.map((slot) => (
            <div key={slot.genes.seed} className="flex flex-col items-center gap-1">
              <PixelPortrait
                genes={slot.genes}
                size={192}
                label={`${slot.caption}のドット絵サンプル`}
                className={`w-full aspect-square rounded-2xl border ${
                  slot.archetype === 'gold'
                    ? 'border-amber-300 bg-amber-50'
                    : 'border-[#EAE2DE] bg-white'
                }`}
              />
              <span className="text-[11px] font-bold text-[#78716C] whitespace-nowrap">
                {slot.caption}
              </span>
            </div>
          ))}
        </div>

        {bestRecord && (
          <p data-testid="title-best-record" className="text-xs font-bold text-[#78716C]">
            ハイスコア{' '}
            <span className="font-num text-sm font-extrabold text-[#1C1917]">
              {bestRecord.highScore.toLocaleString('ja-JP')}点
            </span>
            （ランク{bestRecord.rankId}）
          </p>
        )}
      </div>

      {/* Start */}
      <div className="shrink-0 w-full max-w-[360px] mx-auto flex flex-col items-center gap-2 pt-2">
        <button
          type="button"
          data-start="true"
          onClick={onStart}
          className="w-full min-h-[54px] rounded-2xl bg-[#F43F5E] hover:bg-[#E11D48] active:scale-[0.98] text-white font-pixel text-xl font-extrabold tracking-widest shadow-[0_6px_0_#BE123C] active:shadow-[0_2px_0_#BE123C] active:translate-y-1 transition-all whitespace-nowrap cursor-pointer"
        >
          スタート
        </button>
        <p className="text-[11px] font-bold text-[#A8A29E] text-center whitespace-nowrap">
          スワイプ / ボタン / キーボード ← → で判定
        </p>
      </div>
    </div>
  );
}
