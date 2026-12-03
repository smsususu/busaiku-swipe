import { useCallback, useEffect, useRef, useState } from 'react';
import { Heart, X } from 'lucide-react';
import { GameHud } from './components/GameHud';
import { PauseModal } from './components/PauseModal';
import { ResultScreen } from './components/ResultScreen';
import { SwipeCard } from './components/SwipeCard';
import { TitleScreen } from './components/TitleScreen';
import {
  emptyIncidents,
  evaluateDecision,
  GAME_DURATION_SEC,
  generateProfileCard,
  getComboMultiplier,
  loadBestRecord,
  MAX_HEARTS,
  pickCommentary,
  saveBestRecordIfHigher,
} from './game/rules';
import { sound } from './game/sound';
import { initAnalytics, trackEvent } from './analytics';
import {
  BestRecord,
  GameOverReason,
  GamePhase,
  ProfileCard,
  RunStats,
  SwipeDirection,
} from './game/types';

interface ScorePopup {
  id: number;
  text: string;
  subtext?: string;
  tone: 'good' | 'gold' | 'bad';
}

export default function App() {
  const [phase, setPhase] = useState<GamePhase>('title');
  const [bestRecord, setBestRecord] = useState<BestRecord | null>(() => loadBestRecord());
  const [muted, setMuted] = useState(false);

  // Active gameplay HUD state
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [hearts, setHearts] = useState(MAX_HEARTS);
  const [justDamagedHeart, setJustDamagedHeart] = useState<number | null>(null);
  const [timeDisplay, setTimeDisplay] = useState(GAME_DURATION_SEC);
  const [feverRemaining, setFeverRemaining] = useState(0);
  const [commentary, setCommentary] = useState('');
  const [commentaryTone, setCommentaryTone] = useState<'neutral' | 'good' | 'great' | 'bad'>('neutral');
  const [commentaryKey, setCommentaryKey] = useState(0);
  const [shaking, setShaking] = useState(false);
  const [popup, setPopup] = useState<ScorePopup | null>(null);

  // Card stack: [currentCard, nextCard]
  const [cards, setCards] = useState<[ProfileCard, ProfileCard]>(() => [
    generateProfileCard(0),
    generateProfileCard(0),
  ]);
  const [exitDirection, setExitDirection] = useState<SwipeDirection | null>(null);

  // End-of-run frozen snapshot
  const [runStats, setRunStats] = useState<RunStats | null>(null);

  // Mutable live refs for 60fps loop & zero stale closures
  const phaseRef = useRef<GamePhase>('title');
  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const maxComboRef = useRef(0);
  const heartsRef = useRef(MAX_HEARTS);
  const timeLeftRef = useRef(GAME_DURATION_SEC);
  const feverRef = useRef(0);
  const totalJudgedRef = useRef(0);
  const correctCountRef = useRef(0);
  const eliminatedRef = useRef(0);
  const matchedRef = useRef(0);
  const cardShownAtRef = useRef<number>(performance.now());
  const animatingRef = useRef(false);
  const lastCommentaryRef = useRef('');
  const lastTickSecRef = useRef(GAME_DURATION_SEC);
  const popupSeqRef = useRef(1);
  const recentNamesRef = useRef<string[]>([]);
  const recentCommentsRef = useRef<string[]>([]);
  const generatedCountRef = useRef(0);
  const rescueRef = useRef(false);
  const incidentsRef = useRef(emptyIncidents());
  const exitTimeoutRef = useRef<number | null>(null);
  const shakeTimeoutRef = useRef<number | null>(null);

  // Direct DOM refs for 60fps time bar mutation
  const timeBarRef = useRef<HTMLDivElement | null>(null);
  const timeGhostRef = useRef<HTMLDivElement | null>(null);

  // Sync game state machine to document.body.dataset.state
  useEffect(() => {
    phaseRef.current = phase;
    document.body.dataset.state = phase;
  }, [phase]);

  // Generate the next card. The first 3 cards of a run (and a forced
  // "rescue" card right after a miss) are plain ugly/attractive cards so
  // the player can learn (or recover) before special archetypes hit.
  const nextCard = useCallback((elapsed: number, forceSafe = false) => {
    const safe = forceSafe || generatedCountRef.current < 3;
    const forced = safe
      ? Math.random() < 0.5
        ? ('ugly' as const)
        : ('attractive' as const)
      : undefined;
    const card = generateProfileCard(
      elapsed,
      Math.random,
      forced,
      new Set(recentNamesRef.current),
      new Set(recentCommentsRef.current)
    );
    recentNamesRef.current = [...recentNamesRef.current.slice(-5), card.name];
    recentCommentsRef.current = [
      ...recentCommentsRef.current.slice(-11),
      card.comment,
    ];
    generatedCountRef.current += 1;
    return card;
  }, []);

  // Google Analytics (no-op until VITE_GA_ID is set at build time)
  useEffect(() => {
    initAnalytics();
  }, []);

  const finishGame = useCallback((reason: GameOverReason) => {
    if (phaseRef.current === 'gameover') return;
    trackEvent('game_end', {
      game: 'busaiku-swipe',
      score: scoreRef.current,
      reason,
      max_combo: maxComboRef.current,
    });
    if (exitTimeoutRef.current !== null) {
      window.clearTimeout(exitTimeoutRef.current);
      exitTimeoutRef.current = null;
    }
    animatingRef.current = false;
    phaseRef.current = 'gameover';
    document.body.dataset.state = 'gameover';
    sound.playGameOver();

    const finalScore = scoreRef.current;
    const { record, isNewRecord } = saveBestRecordIfHigher(finalScore);
    setBestRecord(record);
    setRunStats({
      score: finalScore,
      totalJudged: totalJudgedRef.current,
      correctCount: correctCountRef.current,
      maxCombo: maxComboRef.current,
      correctlyEliminated: eliminatedRef.current,
      matchedCount: matchedRef.current,
      gameOverReason: reason,
      isNewRecord,
      incidents: { ...incidentsRef.current },
    });
    setPhase('gameover');
  }, []);

  const startGame = useCallback(() => {
    if (exitTimeoutRef.current !== null) {
      window.clearTimeout(exitTimeoutRef.current);
      exitTimeoutRef.current = null;
    }
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }

    scoreRef.current = 0;
    comboRef.current = 0;
    maxComboRef.current = 0;
    heartsRef.current = MAX_HEARTS;
    timeLeftRef.current = GAME_DURATION_SEC;
    feverRef.current = 0;
    totalJudgedRef.current = 0;
    correctCountRef.current = 0;
    eliminatedRef.current = 0;
    matchedRef.current = 0;
    animatingRef.current = false;
    lastTickSecRef.current = GAME_DURATION_SEC;
    cardShownAtRef.current = performance.now();

    const openingLine = pickCommentary('game_start');
    lastCommentaryRef.current = openingLine;

    setScore(0);
    setCombo(0);
    setHearts(MAX_HEARTS);
    setJustDamagedHeart(null);
    setTimeDisplay(GAME_DURATION_SEC);
    setFeverRemaining(0);
    setCommentary(openingLine);
    setCommentaryTone('neutral');
    setCommentaryKey((k) => k + 1);
    setShaking(false);
    setPopup(null);
    setExitDirection(null);
    setRunStats(null);
    recentNamesRef.current = [];
    recentCommentsRef.current = [];
    generatedCountRef.current = 0;
    rescueRef.current = false;
    incidentsRef.current = emptyIncidents();
    setCards([nextCard(0), nextCard(0)]);

    phaseRef.current = 'playing';
    document.body.dataset.state = 'playing';
    setPhase('playing');
    sound.playStart();
    trackEvent('game_start', { game: 'busaiku-swipe' });
  }, [nextCard]);

  // Support ?autostart=1 for automated testing and instant play
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      startGame();
    }
  }, [startGame]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      sound.setMuted(next);
      return next;
    });
  }, []);

  const handlePause = useCallback(() => {
    if (phaseRef.current === 'playing') {
      setPhase('paused');
    } else if (phaseRef.current === 'paused') {
      cardShownAtRef.current = performance.now();
      setPhase('playing');
    }
  }, []);

  const handleReturnToTitle = useCallback(() => {
    if (exitTimeoutRef.current !== null) {
      window.clearTimeout(exitTimeoutRef.current);
      exitTimeoutRef.current = null;
    }
    animatingRef.current = false;
    setPhase('title');
  }, []);

  const handleSwipe = useCallback(
    (direction: SwipeDirection) => {
      if (phaseRef.current !== 'playing' || animatingRef.current) return;
      animatingRef.current = true;
      setExitDirection(direction);

      const currentCard = cards[0];
      const now = performance.now();
      const decisionMs = Math.max(0, now - cardShownAtRef.current);

      const result = evaluateDecision({
        card: currentCard,
        direction,
        decisionMs,
        currentScore: scoreRef.current,
        currentCombo: comboRef.current,
        maxCombo: maxComboRef.current,
        hearts: heartsRef.current,
        timeLeft: timeLeftRef.current,
        feverRemaining: feverRef.current,
      });

      totalJudgedRef.current += 1;
      if (result.isCorrect) {
        correctCountRef.current += 1;
        if (direction === 'left') {
          eliminatedRef.current += 1;
        } else {
          matchedRef.current += 1;
        }
      }

      // Track share-worthy incidents and arm the rescue card on a miss.
      if (result.isCorrect) {
        if (currentCard.archetype === 'josou') incidentsRef.current.josouSpotted += 1;
        if (currentCard.archetype === 'gold') incidentsRef.current.goldMatched += 1;
      } else {
        rescueRef.current = true;
        if (currentCard.archetype === 'josou') incidentsRef.current.josouFooled += 1;
        else if (currentCard.archetype === 'cat') incidentsRef.current.catRejected += 1;
        else if (currentCard.archetype === 'mine') incidentsRef.current.mineFooled += 1;
      }

      scoreRef.current = result.newScore;
      comboRef.current = result.newCombo;
      maxComboRef.current = result.newMaxCombo;
      heartsRef.current = result.newHearts;
      timeLeftRef.current = result.newTimeLeft;
      feverRef.current = result.newFeverRemaining;

      setScore(result.newScore);
      setCombo(result.newCombo);
      setHearts(result.newHearts);
      setTimeDisplay(result.newTimeLeft);
      setFeverRemaining(result.newFeverRemaining);

      // Update live time bar immediately
      const pct = `${Math.max(0, Math.min(100, (result.newTimeLeft / GAME_DURATION_SEC) * 100))}%`;
      if (timeBarRef.current) timeBarRef.current.style.width = pct;
      if (timeGhostRef.current && result.timeDelta >= 0) {
        timeGhostRef.current.style.width = pct;
      }

      // Commentary update
      const line = pickCommentary(result.commentaryScene, Math.random, lastCommentaryRef.current);
      lastCommentaryRef.current = line;
      setCommentary(line);
      setCommentaryKey((k) => k + 1);

      if (result.isCorrect) {
        const isGreat =
          result.feverTriggered ||
          currentCard.archetype === 'gold' ||
          currentCard.archetype === 'mine' ||
          currentCard.archetype === 'josou' ||
          currentCard.archetype === 'gem';
        setCommentaryTone(isGreat ? 'great' : 'good');

        // Audio feedback matched to archetype
        if (result.feverTriggered) {
          sound.playFever();
        } else if (currentCard.archetype === 'gold') {
          sound.playGold();
        } else if (currentCard.archetype === 'cat') {
          sound.playCatLike();
        } else if (currentCard.archetype === 'mine') {
          sound.playCorrectMine();
        } else if (currentCard.archetype === 'josou') {
          sound.playCorrectMine();
        } else if (currentCard.archetype === 'gem') {
          sound.playCorrectGem();
        } else {
          sound.playCorrect(result.newCombo);
        }

        // Score popup
        const subParts: string[] = [];
        if (result.timeDelta > 0) subParts.push(`+${result.timeDelta}秒!`);
        if (result.feverTriggered) subParts.push('FEVER 2倍!');
        else if (result.speedBonus >= 35) subParts.push(`SPEED +${result.speedBonus}`);

        setPopup({
          id: popupSeqRef.current++,
          text: `+${result.pointsEarned}`,
          subtext: subParts.join(' · ') || undefined,
          tone:
            currentCard.archetype === 'gold' || result.feverTriggered
              ? 'gold'
              : 'good',
        });
      } else {
        setCommentaryTone('bad');
        setJustDamagedHeart(result.newHearts);
        setShaking(true);
        if (shakeTimeoutRef.current !== null) {
          window.clearTimeout(shakeTimeoutRef.current);
        }
        shakeTimeoutRef.current = window.setTimeout(() => setShaking(false), 300);

        if (currentCard.archetype === 'cat') {
          sound.playCatMiss();
        } else {
          sound.playMiss();
        }

        setPopup({
          id: popupSeqRef.current++,
          text: `MISS! -3秒`,
          subtext: currentCard.archetype === 'cat' ? '猫を弾くな!!' : 'ハート -1',
          tone: 'bad',
        });
      }

      if (result.isGameOver && result.gameOverReason) {
        exitTimeoutRef.current = window.setTimeout(() => {
          finishGame(result.gameOverReason!);
        }, 380);
        return;
      }

      // Advance deck after card flies out. After a miss, the very next
      // card is a plain rescue card so the player can recover.
      exitTimeoutRef.current = window.setTimeout(() => {
        const elapsed = Math.max(0, GAME_DURATION_SEC - timeLeftRef.current);
        if (rescueRef.current) {
          rescueRef.current = false;
          setCards([nextCard(elapsed, true), nextCard(elapsed)]);
        } else {
          setCards((prev) => [prev[1], nextCard(elapsed)]);
        }
        setExitDirection(null);
        cardShownAtRef.current = performance.now();
        animatingRef.current = false;
      }, 190);
    },
    [cards, finishGame, nextCard]
  );

  // Clamped 60fps simulation loop for timer & fever countdown
  useEffect(() => {
    if (phase !== 'playing') return;

    let rafId = 0;
    let lastTs = performance.now();
    let uiSyncAccum = 0;

    const tick = (now: number) => {
      if (phaseRef.current !== 'playing') return;
      const dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
      lastTs = now;

      // Update countdown
      timeLeftRef.current = Math.max(0, timeLeftRef.current - dt);
      if (feverRef.current > 0) {
        feverRef.current = Math.max(0, feverRef.current - dt);
      }

      // Smoothly mutate DOM width directly at 60fps without triggering React renders
      const pct = `${Math.max(0, Math.min(100, (timeLeftRef.current / GAME_DURATION_SEC) * 100))}%`;
      if (timeBarRef.current) {
        timeBarRef.current.style.width = pct;
      }

      // Soft tick SFX in final 5 seconds
      const ceilSec = Math.ceil(timeLeftRef.current);
      if (ceilSec < lastTickSecRef.current) {
        lastTickSecRef.current = ceilSec;
        if (ceilSec > 0 && ceilSec <= 5) {
          sound.playTick();
        }
      }

      // Sync React HUD numbers at ~10Hz
      uiSyncAccum += dt;
      if (uiSyncAccum >= 0.1 || timeLeftRef.current <= 0) {
        uiSyncAccum = 0;
        setTimeDisplay(timeLeftRef.current);
        setFeverRemaining(feverRef.current);
        if (timeGhostRef.current) {
          timeGhostRef.current.style.width = pct;
        }
      }

      if (timeLeftRef.current <= 0) {
        finishGame('timeup');
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [phase, finishGame]);

  // Unified keyboard shortcuts (ArrowLeft / ArrowRight / Enter / Space / P / Escape / M)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;

      if (e.key === 'm' || e.key === 'M') {
        handleToggleMute();
        return;
      }

      if (phaseRef.current === 'title') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          startGame();
        }
        return;
      }

      if (phaseRef.current === 'playing') {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          handleSwipe('left');
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          handleSwipe('right');
        } else if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
          e.preventDefault();
          handlePause();
        }
        return;
      }

      if (phaseRef.current === 'paused') {
        if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
          e.preventDefault();
          handlePause();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handlePause, handleSwipe, handleToggleMute, startGame]);

  const isFever = phase === 'playing' && feverRemaining > 0;
  const comboMultiplier = getComboMultiplier(combo);

  return (
    <div
      className={`relative h-[100dvh] w-full overflow-hidden flex items-center justify-center transition-colors duration-300 ${
        isFever
          ? 'bg-[#FFF6CC] animate-fever-border'
          : 'bg-[#F3ECE8]'
      }`}
    >
      {/* Subtle desktop radial ambient backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-60 hidden lg:block"
        style={{
          backgroundImage: isFever
            ? 'radial-gradient(circle at 50% 40%, rgba(251,191,36,0.35), transparent 65%)'
            : 'radial-gradient(circle at 20% 20%, rgba(244,63,94,0.10), transparent 45%), radial-gradient(circle at 80% 80%, rgba(251,191,36,0.10), transparent 45%)',
        }}
      />

      {/* Responsive 3-column desktop stage / 1-column full-height mobile app */}
      <div className="relative z-10 h-full w-full max-w-[1160px] flex items-center justify-center lg:gap-8 lg:px-8">
        {/* Desktop Left Info Panel (Scoring & Fever Guide) */}
        <aside className="hidden lg:flex flex-col gap-4 w-[260px] shrink-0">
          <div className="rounded-3xl bg-white/90 border border-[#E6DCD7] p-5 shadow-xs">
            <h2 className="font-pixel text-sm font-extrabold text-[#1C1917] tracking-wider mb-3">
              スコア＆ルール
            </h2>
            <ul className="space-y-2.5 text-[13px] font-bold text-[#44403C]">
              <li className="flex justify-between gap-2">
                <span className="text-[#78716C]">基本得点</span>
                <span className="font-num text-[#1C1917]">+100 × 倍率</span>
              </li>
              <li className="flex justify-between gap-2">
                <span className="text-[#78716C]">コンボ倍率</span>
                <span className="font-num text-rose-600">10毎+0.5 (最大×3)</span>
              </li>
              <li className="flex justify-between gap-2">
                <span className="text-[#78716C]">スピード加算</span>
                <span className="font-num text-emerald-700">最大 +50点</span>
              </li>
              <li className="flex justify-between gap-2">
                <span className="text-[#78716C]">10コンボ</span>
                <span className="text-amber-600">フィーバー5秒(2倍)</span>
              </li>
              <li className="flex justify-between gap-2 pt-2 border-t border-[#EFE8E4]">
                <span className="text-[#78716C]">ミス時</span>
                <span className="text-rose-600">ハート-1 / -3秒</span>
              </li>
            </ul>
          </div>

          <div className="rounded-3xl bg-white/90 border border-[#E6DCD7] p-5 shadow-xs">
            <h2 className="font-pixel text-sm font-extrabold text-[#1C1917] tracking-wider mb-2.5">
              キーボード操作
            </h2>
            <div className="space-y-2 text-[13px] font-bold text-[#44403C]">
              <div className="flex items-center justify-between">
                <span>弾く（ELIMINATE）</span>
                <kbd className="font-num px-2 py-0.5 rounded-lg bg-[#FAF7F5] border border-[#D6CBC4] text-xs">
                  ←
                </kbd>
              </div>
              <div className="flex items-center justify-between">
                <span>いいね（LIKE）</span>
                <kbd className="font-num px-2 py-0.5 rounded-lg bg-[#FAF7F5] border border-[#D6CBC4] text-xs">
                  →
                </kbd>
              </div>
              <div className="flex items-center justify-between">
                <span>一時停止 / 再開</span>
                <kbd className="font-num px-2 py-0.5 rounded-lg bg-[#FAF7F5] border border-[#D6CBC4] text-xs">
                  P / Esc
                </kbd>
              </div>
              <div className="flex items-center justify-between">
                <span>効果音ミュート</span>
                <kbd className="font-num px-2 py-0.5 rounded-lg bg-[#FAF7F5] border border-[#D6CBC4] text-xs">
                  M
                </kbd>
              </div>
            </div>
          </div>
        </aside>

        {/* Center Primary Game Shell (Full 100dvh on mobile, sleek framed console on desktop) */}
        <main
          className={`relative h-full lg:h-[min(840px,94dvh)] w-full max-w-[440px] flex flex-col overflow-hidden lg:rounded-[34px] lg:border-2 lg:border-[#1C1917]/15 lg:shadow-[0_24px_60px_rgba(28,25,23,0.14)] transition-colors ${
            isFever ? 'bg-[#FFFBE6]' : 'bg-[#FAF7F5]'
          } ${shaking ? 'animate-screen-shake' : ''}`}
        >
          {phase === 'title' && (
            <TitleScreen
              bestRecord={bestRecord}
              muted={muted}
              onToggleMute={handleToggleMute}
              onStart={startGame}
            />
          )}

          {(phase === 'playing' || phase === 'paused') && (
            <>
              <GameHud
                score={score}
                combo={combo}
                comboMultiplier={comboMultiplier}
                hearts={hearts}
                justDamagedHeart={justDamagedHeart}
                timeDisplay={timeDisplay}
                timeBarRef={timeBarRef}
                timeGhostRef={timeGhostRef}
                feverRemaining={feverRemaining}
                commentary={commentary}
                commentaryTone={commentaryTone}
                commentaryKey={commentaryKey}
                muted={muted}
                onToggleMute={handleToggleMute}
                onPause={handlePause}
              />

              {/* Center Swipe Card Stack Area */}
              <div className="relative flex-1 min-h-0 w-full px-4 py-2 flex items-center justify-center">
                <div className="relative w-full h-full max-h-[548px]">
                  {/* Back peeking card */}
                  <SwipeCard
                    key={cards[1].id}
                    card={cards[1]}
                    isTop={false}
                    exitDirection={null}
                    onSwipe={handleSwipe}
                    disabled
                  />
                  {/* Front active draggable card */}
                  <SwipeCard
                    key={cards[0].id}
                    card={cards[0]}
                    isTop={true}
                    exitDirection={exitDirection}
                    onSwipe={handleSwipe}
                    disabled={phase !== 'playing'}
                  />

                  {/* Floating Score / Miss Feedback Popup */}
                  {popup && (
                    <div
                      key={popup.id}
                      className="pointer-events-none absolute left-1/2 top-1/3 z-30 animate-float-score text-center"
                    >
                      <div
                        className={`font-pixel text-2xl sm:text-3xl font-extrabold drop-shadow-sm whitespace-nowrap ${
                          popup.tone === 'gold'
                            ? 'text-amber-500'
                            : popup.tone === 'good'
                              ? 'text-emerald-600'
                              : 'text-rose-600'
                        }`}
                        style={{
                          WebkitTextStroke: '1px #FFFFFF',
                          paintOrder: 'stroke fill',
                        }}
                      >
                        {popup.text}
                      </div>
                      {popup.subtext && (
                        <div className="inline-block mt-0.5 px-2 py-0.5 rounded-md bg-stone-900/85 text-white font-bold text-xs whitespace-nowrap">
                          {popup.subtext}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Bottom Thumb-Zone Action Bar */}
              <div className="shrink-0 px-4 pt-1.5 pb-4 sm:pb-5 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    handleSwipe('left');
                  }}
                  aria-label="弾く（左スワイプ）"
                  className="min-h-[60px] rounded-2xl bg-[#334155] hover:bg-[#1E293B] active:scale-[0.97] text-white font-extrabold text-lg shadow-[0_5px_0_#0F172A] active:shadow-[0_2px_0_#0F172A] active:translate-y-0.5 transition-all flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <X className="w-6 h-6 stroke-[3]" />
                  <span>弾く</span>
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    handleSwipe('right');
                  }}
                  aria-label="いいね（右スワイプ）"
                  className="min-h-[60px] rounded-2xl bg-[#F43F5E] hover:bg-[#E11D48] active:scale-[0.97] text-white font-extrabold text-lg shadow-[0_5px_0_#BE123C] active:shadow-[0_2px_0_#BE123C] active:translate-y-0.5 transition-all flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <Heart className="w-6 h-6 fill-white stroke-white" />
                  <span>いいね</span>
                </button>
              </div>
            </>
          )}

          {phase === 'gameover' && runStats && (
            <ResultScreen
              stats={runStats}
              bestRecord={bestRecord}
              onRestart={startGame}
              onTitle={handleReturnToTitle}
            />
          )}

          {phase === 'paused' && (
            <PauseModal
              onResume={handlePause}
              onRestart={startGame}
              onTitle={handleReturnToTitle}
            />
          )}
        </main>

        {/* Desktop Right Info Panel (6 Archetypes Cheat Sheet) */}
        <aside className="hidden lg:flex flex-col gap-4 w-[260px] shrink-0">
          <div className="rounded-3xl bg-white/90 border border-[#E6DCD7] p-5 shadow-xs">
            <h2 className="font-pixel text-sm font-extrabold text-[#1C1917] tracking-wider mb-3">
              登場キャラ7タイプ
            </h2>
            <ul className="space-y-2.5 text-[12.5px] font-bold text-[#44403C]">
              <li>
                <div className="flex items-center justify-between">
                  <span className="text-[#1C1917]">ブサイク枠</span>
                  <span className="text-slate-600">← 弾く</span>
                </div>
                <p className="text-[11px] font-medium text-[#78716C]">
                  残念な顔＋残念な一言
                </p>
              </li>
              <li>
                <div className="flex items-center justify-between">
                  <span className="text-[#1C1917]">素敵枠</span>
                  <span className="text-rose-600">→ いいね</span>
                </div>
                <p className="text-[11px] font-medium text-[#78716C]">
                  整った顔＋まともな一言
                </p>
              </li>
              <li>
                <div className="flex items-center justify-between">
                  <span className="text-rose-700">地雷枠</span>
                  <span className="text-slate-600">← 弾く</span>
                </div>
                <p className="text-[11px] font-medium text-[#78716C]">
                  見た目は素敵でも一言がヤバい
                </p>
              </li>
              <li>
                <div className="flex items-center justify-between">
                  <span className="text-emerald-700">隠れ逸材枠</span>
                  <span className="text-rose-600">→ いいね</span>
                </div>
                <p className="text-[11px] font-medium text-[#78716C]">
                  顔は残念でも中身が神レベル
                </p>
              </li>
              <li>
                <div className="flex items-center justify-between">
                  <span className="text-amber-600">黄金キャラ</span>
                  <span className="text-rose-600">→ いいね</span>
                </div>
                <p className="text-[11px] font-medium text-[#78716C]">
                  +1000点＆残り時間+3秒のSSR
                </p>
              </li>
              <li>
                <div className="flex items-center justify-between">
                  <span className="text-purple-700">女装男子（はずれ）</span>
                  <span className="text-slate-600">← 弾く</span>
                </div>
                <p className="text-[11px] font-medium text-[#78716C]">
                  見た目は女性、中身は男。一言と喉仏でバレる
                </p>
              </li>
              <li>
                <div className="flex items-center justify-between">
                  <span className="text-rose-600">ネコ枠</span>
                  <span className="text-rose-600">→ いいね</span>
                </div>
                <p className="text-[11px] font-medium text-[#78716C]">
                  弾くとミス＆実況がブチギレ
                </p>
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
