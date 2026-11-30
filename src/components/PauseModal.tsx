interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onTitle: () => void;
}

export function PauseModal({ onResume, onRestart, onTitle }: PauseModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
      className="fixed inset-0 z-50 bg-stone-900/55 flex items-center justify-center p-5"
    >
      <div className="w-full max-w-[320px] rounded-3xl bg-white border-2 border-[#1C1917] p-6 shadow-2xl flex flex-col items-center gap-4">
        <h2
          id="pause-title"
          className="font-pixel text-2xl font-extrabold text-[#1C1917] tracking-wider"
        >
          一時停止中
        </h2>
        <p className="text-xs font-bold text-[#6B625D] text-center">
          深呼吸して次のプロフィールに備えよう
        </p>
        <div className="w-full flex flex-col gap-2.5 mt-1">
          <button
            type="button"
            onClick={onResume}
            className="w-full min-h-[48px] rounded-2xl bg-[#F43F5E] hover:bg-[#E11D48] text-white font-bold text-base active:scale-[0.98] transition-transform cursor-pointer"
          >
            再開する
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="w-full min-h-[46px] rounded-2xl bg-[#FAF7F5] hover:bg-[#EFE8E4] border border-[#E6DCD7] text-[#1C1917] font-bold text-sm active:scale-[0.98] transition-transform cursor-pointer"
          >
            最初からやり直す
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="w-full min-h-[44px] rounded-2xl text-[#6B625D] hover:text-[#1C1917] font-bold text-sm transition-colors cursor-pointer"
          >
            タイトルへ戻る
          </button>
        </div>
      </div>
    </div>
  );
}
