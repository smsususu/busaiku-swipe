import {
  CAT_HOBBIES,
  CAT_NAMES,
  CAT_OCCUPATIONS,
  COMMENTS_BY_ARCHETYPE,
  COMMENTARY_LINES,
  FAMILY_NAMES,
  FEMALE_GIVEN_NAMES,
  GEM_OCCUPATIONS,
  GOLD_HOBBIES,
  GOLD_OCCUPATIONS,
  NORMAL_HOBBIES,
  NORMAL_OCCUPATIONS,
  RANKS,
  UGLY_HOBBIES,
  UGLY_OCCUPATIONS,
} from './data';
import {
  Archetype,
  BestRecord,
  CommentaryScene,
  FaceGenes,
  Gender,
  JudgeInput,
  JudgeResult,
  ProfileCard,
  RankInfo,
  RunIncidents,
  SwipeDirection,
} from './types';

export const GAME_DURATION_SEC = 60;
export const MAX_HEARTS = 3;
export const MISS_TIME_PENALTY_SEC = 3;
export const GOLD_TIME_BONUS_SEC = 3;
export const GOLD_BASE_POINTS = 1000;
export const NORMAL_BASE_POINTS = 100;
export const MAX_SPEED_BONUS = 50;
export const FEVER_DURATION_SEC = 5;
export const FEVER_COMBO_STEP = 10;
export const BEST_RECORD_STORAGE_KEY = 'busaiku_swipe_best_v1';

export type Rng = () => number;

export function getCorrectDirection(archetype: Archetype): SwipeDirection {
  switch (archetype) {
    case 'ugly':
    case 'mine':
    case 'josou':
      return 'left';
    case 'attractive':
    case 'gem':
    case 'gold':
    case 'cat':
      return 'right';
  }
}

/**
 * Returns archetype spawn weights summing to 100.
 * As time elapses (progress 0 -> 1), mine and gem increase while ugly and attractive decrease.
 */
export function getArchetypeWeights(elapsedSec: number): Record<Archetype, number> {
  const progress = Math.max(0, Math.min(1, elapsedSec / GAME_DURATION_SEC));
  // Difficulty curve: special archetypes (mine/gem/josou) rise from 38% to
  // 58% over the run while plain ugly/attractive fall away.
  // Start: ugly 28, attractive 28, mine 17, gem 16, gold 3, cat 3, josou 5 (sum 100)
  // End:   ugly 18, attractive 18, mine 26, gem 24, gold 3, cat 3, josou 8 (sum 100)
  return {
    ugly: 28 - 10 * progress,
    attractive: 28 - 10 * progress,
    mine: 17 + 9 * progress,
    gem: 16 + 8 * progress,
    gold: 3,
    cat: 3,
    josou: 5 + 3 * progress,
  };
}

export function pickArchetype(elapsedSec: number, rng: Rng = Math.random): Archetype {
  const weights = getArchetypeWeights(elapsedSec);
  const roll = rng() * 100;
  let acc = 0;
  const order: Archetype[] = ['ugly', 'attractive', 'mine', 'gem', 'gold', 'cat', 'josou'];
  for (const key of order) {
    acc += weights[key];
    if (roll < acc) return key;
  }
  return 'attractive';
}

export function getComboMultiplier(combo: number): number {
  if (combo <= 0) return 1.0;
  const steps = Math.floor(combo / 10);
  return Math.min(3.0, 1.0 + steps * 0.5);
}

export function calculateSpeedBonus(decisionMs: number): number {
  if (decisionMs <= 700) return MAX_SPEED_BONUS;
  if (decisionMs >= 3700) return 0;
  const ratio = 1 - (decisionMs - 700) / 3000;
  return Math.round(MAX_SPEED_BONUS * Math.max(0, Math.min(1, ratio)));
}

export function getCommentaryScene(
  archetype: Archetype,
  isCorrect: boolean,
  feverTriggered: boolean
): CommentaryScene {
  if (isCorrect && feverTriggered && archetype !== 'gold') {
    return 'fever_start';
  }
  const prefix = isCorrect ? 'correct' : 'miss';
  return `${prefix}_${archetype}` as CommentaryScene;
}

export function evaluateDecision(input: JudgeInput): JudgeResult {
  const {
    card,
    direction,
    decisionMs,
    currentScore,
    currentCombo,
    maxCombo,
    hearts,
    timeLeft,
    feverRemaining,
  } = input;

  const isCorrect = direction === card.correctDirection;

  if (isCorrect) {
    const newCombo = currentCombo + 1;
    const newMaxCombo = Math.max(maxCombo, newCombo);
    const feverTriggered = newCombo > 0 && newCombo % FEVER_COMBO_STEP === 0;
    const newFeverRemaining = feverTriggered ? FEVER_DURATION_SEC : feverRemaining;
    const isFeverActive = feverTriggered || feverRemaining > 0;
    const feverMultiplier = isFeverActive ? 2 : 1;
    const comboMultiplier = getComboMultiplier(newCombo);

    let basePoints = 0;
    let speedBonus = 0;
    let pointsEarned = 0;
    let timeDelta = 0;

    if (card.archetype === 'gold') {
      basePoints = GOLD_BASE_POINTS;
      speedBonus = calculateSpeedBonus(decisionMs);
      pointsEarned = Math.round((basePoints + speedBonus) * feverMultiplier);
      timeDelta = GOLD_TIME_BONUS_SEC;
    } else {
      basePoints = Math.round(NORMAL_BASE_POINTS * comboMultiplier);
      speedBonus = calculateSpeedBonus(decisionMs);
      pointsEarned = Math.round((basePoints + speedBonus) * feverMultiplier);
    }

    const newTimeLeft = Math.max(0, timeLeft + timeDelta);
    const commentaryScene = getCommentaryScene(card.archetype, true, feverTriggered);

    return {
      isCorrect: true,
      pointsEarned,
      basePoints,
      speedBonus,
      comboMultiplier,
      feverMultiplier,
      newScore: currentScore + pointsEarned,
      newCombo,
      newMaxCombo,
      newHearts: hearts,
      newTimeLeft,
      timeDelta,
      feverTriggered,
      newFeverRemaining,
      commentaryScene,
      isGameOver: false,
      gameOverReason: null,
    };
  }

  // Miss path
  const newHearts = Math.max(0, hearts - 1);
  const newTimeLeft = Math.max(0, timeLeft - MISS_TIME_PENALTY_SEC);
  const isGameOver = newHearts <= 0 || newTimeLeft <= 0;
  const gameOverReason =
    newHearts <= 0 ? 'hearts' : newTimeLeft <= 0 ? 'timeup' : null;
  const commentaryScene = getCommentaryScene(card.archetype, false, false);

  return {
    isCorrect: false,
    pointsEarned: 0,
    basePoints: 0,
    speedBonus: 0,
    comboMultiplier: 1.0,
    feverMultiplier: 1,
    newScore: currentScore,
    newCombo: 0,
    newMaxCombo: maxCombo,
    newHearts,
    newTimeLeft,
    timeDelta: -MISS_TIME_PENALTY_SEC,
    feverTriggered: false,
    newFeverRemaining: feverRemaining,
    commentaryScene,
    isGameOver,
    gameOverReason,
  };
}

export function getRankForScore(score: number): RankInfo {
  for (const rank of RANKS) {
    if (score >= rank.minScore) return rank;
  }
  return RANKS[RANKS.length - 1];
}

export function emptyIncidents(): RunIncidents {
  return {
    josouFooled: 0,
    josouSpotted: 0,
    catRejected: 0,
    mineFooled: 0,
    goldMatched: 0,
  };
}

/**
 * Picks the single most share-worthy incident of the run, or null when
 * nothing notable happened.
 */
export function buildIncidentLine(inc: RunIncidents): string | null {
  if (inc.josouFooled >= 2) return `女装男子に${inc.josouFooled}回引っかかった`;
  if (inc.josouSpotted >= 2) return `女装男子を${inc.josouSpotted}人見抜いた`;
  if (inc.catRejected >= 1)
    return inc.catRejected >= 2
      ? `ネコを${inc.catRejected}回も弾いて実況を激怒させた`
      : 'ネコを弾いて実況を激怒させた';
  if (inc.mineFooled >= 2) return `地雷に${inc.mineFooled}回引っかかった`;
  if (inc.goldMatched >= 2) return `黄金キャラを${inc.goldMatched}人引き当てた`;
  if (inc.josouFooled === 1) return '女装男子に引っかかった';
  return null;
}

export function buildXShareText(
  score: number,
  rank: RankInfo,
  incident?: string | null
): string {
  const formattedScore = score.toLocaleString('ja-JP');
  if (incident) {
    const withIncident = `『ブサイク・スワイプ』${incident}！スコア${formattedScore}点でランク${rank.id}「${rank.title}」 #ブサイクスワイプ`;
    if (withIncident.length <= 100) return withIncident;
  }
  const full = `『ブサイク・スワイプ』で${formattedScore}点！ランク${rank.id}「${rank.title}」を獲得！地雷を避けて逸材を探せ #ブサイクスワイプ`;
  if (full.length <= 100) return full;
  return `『ブサイク・スワイプ』${formattedScore}点！ランク${rank.id}「${rank.title}」 #ブサイクスワイプ`.slice(0, 100);
}

export function buildXShareUrl(
  score: number,
  rank: RankInfo,
  incident?: string | null
): string {
  const text = buildXShareText(score, rank, incident);
  return `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
}

function pick<T>(arr: readonly T[], rng: Rng): T {
  return arr[Math.floor(rng() * arr.length) % arr.length];
}

export function pickCommentary(
  scene: CommentaryScene,
  rng: Rng = Math.random,
  avoid?: string
): string {
  const pool = COMMENTARY_LINES[scene];
  if (pool.length <= 1) return pool[0];
  let choice = pick(pool, rng);
  if (avoid && choice === avoid) {
    choice = pool[(pool.indexOf(choice) + 1) % pool.length];
  }
  return choice;
}

export function generateFaceGenes(
  archetype: Archetype,
  gender: Gender,
  rng: Rng = Math.random,
  isJosou = false
): FaceGenes {
  const visualTier =
    archetype === 'gold'
      ? 'gold'
      : archetype === 'cat'
        ? 'cat'
        : archetype === 'ugly' || archetype === 'gem'
          ? 'ugly'
          : 'attractive';

  const rInt = (n: number) => Math.floor(rng() * n);
  return {
    seed: Math.floor(rng() * 1_000_000),
    archetype,
    gender,
    visualTier,
    skinIdx: rInt(6),
    hairStyleIdx: rInt(8),
    hairColorIdx: rInt(7),
    eyeIdx: rInt(7),
    browIdx: rInt(6),
    noseIdx: rInt(5),
    mouthIdx: rInt(7),
    headShapeIdx: rInt(5),
    accessoryIdx: rInt(8),
    outfitColorIdx: rInt(8),
    bgIdx: rInt(6),
    catCoatIdx: rInt(6),
    catCollarIdx: rInt(5),
    isJosou,
  };
}

let cardSeq = 1;

export function generateProfileCard(
  elapsedSec: number,
  rng: Rng = Math.random,
  forcedArchetype?: Archetype,
  avoidNames?: ReadonlySet<string>,
  avoidComments?: ReadonlySet<string>
): ProfileCard {
  const archetype = forcedArchetype ?? pickArchetype(elapsedSec, rng);
  // Male-player premise: human cards are women, except the rare josou
  // (cross-dressing man) dud. Josou faces are drawn as female.
  const gender: Gender =
    archetype === 'cat' ? 'cat' : archetype === 'josou' ? 'male' : 'female';

  // Avoid repeating the same full name back-to-back within a run.
  let name = '';
  for (let attempt = 0; attempt < 6; attempt++) {
    if (archetype === 'cat') {
      name = pick(CAT_NAMES, rng);
    } else {
      const family = pick(FAMILY_NAMES, rng);
      const given = pick(FEMALE_GIVEN_NAMES, rng);
      name = `${family} ${given}`;
    }
    if (!avoidNames || !avoidNames.has(name)) break;
  }

  const age = 20 + Math.floor(rng() * 20); // 20..39 inclusive

  let occupation: string;
  let hobby: string;
  if (archetype === 'cat') {
    occupation = pick(CAT_OCCUPATIONS, rng);
    hobby = pick(CAT_HOBBIES, rng);
  } else if (archetype === 'gold') {
    occupation = pick(GOLD_OCCUPATIONS, rng);
    hobby = pick(GOLD_HOBBIES, rng);
  } else if (archetype === 'ugly') {
    occupation = pick(UGLY_OCCUPATIONS, rng);
    hobby = pick(UGLY_HOBBIES, rng);
  } else if (archetype === 'gem') {
    occupation = pick(GEM_OCCUPATIONS, rng);
    hobby = pick(NORMAL_HOBBIES, rng);
  } else {
    // attractive & mine share normal occupations & hobbies so player reads one-liner
    occupation = pick(NORMAL_OCCUPATIONS, rng);
    hobby = pick(NORMAL_HOBBIES, rng);
  }

  // Avoid repeating a one-liner that appeared recently in this run.
  const commentPool = COMMENTS_BY_ARCHETYPE[archetype];
  let comment = pick(commentPool, rng);
  if (avoidComments && avoidComments.size > 0) {
    for (let attempt = 0; attempt < 6 && avoidComments.has(comment); attempt++) {
      comment = pick(commentPool, rng);
    }
    if (avoidComments.has(comment)) {
      const fresh = commentPool.find((c) => !avoidComments.has(c));
      if (fresh) comment = fresh;
    }
  }
  const face = generateFaceGenes(
    archetype,
    archetype === 'josou' ? 'female' : gender,
    rng,
    archetype === 'josou'
  );

  return {
    id: `card_${cardSeq++}_${face.seed}`,
    archetype,
    gender,
    name,
    age,
    occupation,
    hobby,
    comment,
    correctDirection: getCorrectDirection(archetype),
    face,
  };
}

export function loadBestRecord(): BestRecord | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(BEST_RECORD_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<BestRecord>;
    if (
      typeof parsed.highScore === 'number' &&
      typeof parsed.rankId === 'string' &&
      typeof parsed.rankTitle === 'string'
    ) {
      return {
        highScore: parsed.highScore,
        rankId: parsed.rankId as BestRecord['rankId'],
        rankTitle: parsed.rankTitle,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveBestRecordIfHigher(score: number): {
  record: BestRecord;
  isNewRecord: boolean;
} {
  const rank = getRankForScore(score);
  const existing = loadBestRecord();
  const isNewRecord = !existing || score > existing.highScore;
  const record: BestRecord = isNewRecord
    ? { highScore: score, rankId: rank.id, rankTitle: rank.title }
    : existing;

  if (isNewRecord) {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(BEST_RECORD_STORAGE_KEY, JSON.stringify(record));
      }
    } catch {
      // ignore storage errors
    }
  }
  return { record, isNewRecord };
}
