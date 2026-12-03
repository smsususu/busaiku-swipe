import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COMMENTS_BY_ARCHETYPE,
  COMMENTARY_LINES,
  RANKS,
} from './data';
import {
  buildIncidentLine,
  buildXShareText,
  buildXShareUrl,
  calculateSpeedBonus,
  emptyIncidents,
  evaluateDecision,
  FEVER_DURATION_SEC,
  GAME_DURATION_SEC,
  generateProfileCard,
  getArchetypeWeights,
  getComboMultiplier,
  getCorrectDirection,
  getRankForScore,
  GOLD_BASE_POINTS,
  GOLD_TIME_BONUS_SEC,
  MAX_HEARTS,
  MISS_TIME_PENALTY_SEC,
} from './rules';
import { Archetype, CommentaryScene } from './types';

function makeSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

test('data completeness: every archetype has >= 15 one-liners and every commentary scene has >= 5 lines', () => {
  const archetypes: Archetype[] = ['ugly', 'attractive', 'mine', 'gem', 'gold', 'cat'];
  for (const a of archetypes) {
    assert.ok(
      COMMENTS_BY_ARCHETYPE[a].length >= 15,
      `Expected >=15 comments for ${a}, got ${COMMENTS_BY_ARCHETYPE[a].length}`
    );
  }
  const scenes = Object.keys(COMMENTARY_LINES) as CommentaryScene[];
  for (const s of scenes) {
    assert.ok(
      COMMENTARY_LINES[s].length >= 5,
      `Expected >=5 commentary lines for ${s}, got ${COMMENTARY_LINES[s].length}`
    );
  }
});

test('correct swipe directions match specification for all 6 archetypes', () => {
  assert.equal(getCorrectDirection('ugly'), 'left');
  assert.equal(getCorrectDirection('mine'), 'left');
  assert.equal(getCorrectDirection('attractive'), 'right');
  assert.equal(getCorrectDirection('gem'), 'right');
  assert.equal(getCorrectDirection('gold'), 'right');
  assert.equal(getCorrectDirection('cat'), 'right');
});

test('combo multiplier increases by +0.5 every 10 combo and caps at x3.0', () => {
  assert.equal(getComboMultiplier(0), 1.0);
  assert.equal(getComboMultiplier(1), 1.0);
  assert.equal(getComboMultiplier(9), 1.0);
  assert.equal(getComboMultiplier(10), 1.5);
  assert.equal(getComboMultiplier(19), 1.5);
  assert.equal(getComboMultiplier(20), 2.0);
  assert.equal(getComboMultiplier(30), 2.5);
  assert.equal(getComboMultiplier(40), 3.0);
  assert.equal(getComboMultiplier(99), 3.0);
});

test('speed bonus scales cleanly between 0 and 50 points', () => {
  assert.equal(calculateSpeedBonus(300), 50);
  assert.equal(calculateSpeedBonus(700), 50);
  assert.equal(calculateSpeedBonus(2200), 25);
  assert.equal(calculateSpeedBonus(4000), 0);
});

test('dynamic archetype weights sum to 100 and increase mine & gem over time', () => {
  const start = getArchetypeWeights(0);
  const mid = getArchetypeWeights(GAME_DURATION_SEC / 2);
  const end = getArchetypeWeights(GAME_DURATION_SEC);

  const sum = (w: Record<Archetype, number>) =>
    Object.values(w).reduce((a, b) => a + b, 0);

  assert.equal(sum(start), 100);
  assert.equal(sum(mid), 100);
  assert.equal(sum(end), 100);

  assert.equal(start.ugly, 28);
  assert.equal(start.attractive, 28);
  assert.equal(start.mine, 17);
  assert.equal(start.gem, 16);
  assert.equal(start.gold, 3);
  assert.equal(start.cat, 3);
  assert.equal(start.josou, 5);

  assert.ok(end.mine > start.mine, 'mine weight should increase over time');
  assert.ok(end.gem > start.gem, 'gem weight should increase over time');
  assert.equal(end.gold, 3);
  assert.equal(end.cat, 3);
});

test('10-combo triggers 5s Fever Time with 2x score multiplier', () => {
  const rng = makeSeededRng(42);
  const card = generateProfileCard(10, rng, 'attractive');
  const res = evaluateDecision({
    card,
    direction: 'right',
    decisionMs: 500, // +50 speed bonus
    currentScore: 1000,
    currentCombo: 9, // reaching 10!
    maxCombo: 9,
    hearts: MAX_HEARTS,
    timeLeft: 45,
    feverRemaining: 0,
  });

  assert.equal(res.isCorrect, true);
  assert.equal(res.newCombo, 10);
  assert.equal(res.comboMultiplier, 1.5);
  assert.equal(res.feverTriggered, true);
  assert.equal(res.newFeverRemaining, FEVER_DURATION_SEC);
  assert.equal(res.feverMultiplier, 2);
  // (100 * 1.5 + 50) * 2 = 400
  assert.equal(res.pointsEarned, 400);
  assert.equal(res.newScore, 1400);
  assert.equal(res.commentaryScene, 'fever_start');
});

test('golden character awards +1000 base points and +3 seconds', () => {
  const rng = makeSeededRng(7);
  const card = generateProfileCard(20, rng, 'gold');
  const res = evaluateDecision({
    card,
    direction: 'right',
    decisionMs: 5000, // 0 speed bonus
    currentScore: 500,
    currentCombo: 2,
    maxCombo: 2,
    hearts: 3,
    timeLeft: 30,
    feverRemaining: 0,
  });

  assert.equal(res.isCorrect, true);
  assert.equal(res.basePoints, GOLD_BASE_POINTS);
  assert.equal(res.pointsEarned, 1000);
  assert.equal(res.timeDelta, GOLD_TIME_BONUS_SEC);
  assert.equal(res.newTimeLeft, 33);
  assert.equal(res.commentaryScene, 'correct_gold');
});

test('rejecting a cat is a miss, resets combo, deducts 3s & 1 heart, and triggers angry cat commentary', () => {
  const rng = makeSeededRng(99);
  const card = generateProfileCard(5, rng, 'cat');
  const res = evaluateDecision({
    card,
    direction: 'left',
    decisionMs: 900,
    currentScore: 600,
    currentCombo: 8,
    maxCombo: 8,
    hearts: 3,
    timeLeft: 40,
    feverRemaining: 0,
  });

  assert.equal(res.isCorrect, false);
  assert.equal(res.newCombo, 0);
  assert.equal(res.newHearts, 2);
  assert.equal(res.newTimeLeft, 40 - MISS_TIME_PENALTY_SEC);
  assert.equal(res.commentaryScene, 'miss_cat');
  assert.equal(res.isGameOver, false);
});

test('losing final heart ends game with hearts reason', () => {
  const rng = makeSeededRng(123);
  const card = generateProfileCard(15, rng, 'mine');
  const res = evaluateDecision({
    card,
    direction: 'right', // wrong!
    decisionMs: 1200,
    currentScore: 1500,
    currentCombo: 4,
    maxCombo: 12,
    hearts: 1,
    timeLeft: 25,
    feverRemaining: 0,
  });

  assert.equal(res.isCorrect, false);
  assert.equal(res.newHearts, 0);
  assert.equal(res.isGameOver, true);
  assert.equal(res.gameOverReason, 'hearts');
  assert.equal(res.commentaryScene, 'miss_mine');
});

test('profile generator produces valid ages (20-39) and required fields', () => {
  const rng = makeSeededRng(2026);
  for (let i = 0; i < 60; i++) {
    const card = generateProfileCard(i, rng);
    assert.ok(card.age >= 20 && card.age <= 39, `Invalid age ${card.age}`);
    assert.ok(card.name.length > 0);
    assert.ok(card.occupation.length > 0);
    assert.ok(card.hobby.length > 0);
    assert.ok(card.comment.length > 0);
  }
});

test('ranks and X share text meet exact titles and <=100 character limit', () => {
  assert.equal(getRankForScore(0).id, 'D');
  assert.equal(getRankForScore(0).title, 'スワイプ初心者');
  assert.equal(getRankForScore(1200).id, 'C');
  assert.equal(getRankForScore(1200).title, '人を見る目ゼロ');
  assert.equal(getRankForScore(2800).id, 'B');
  assert.equal(getRankForScore(2800).title, 'プロフィール読者');
  assert.equal(getRankForScore(5000).id, 'A');
  assert.equal(getRankForScore(5000).title, 'マッチングの達人');
  assert.equal(getRankForScore(8000).id, 'S');
  assert.equal(getRankForScore(8000).title, '運命判定士');

  for (const rank of RANKS) {
    const text = buildXShareText(99999, rank);
    assert.ok(text.length <= 100, `X share text exceeded 100 chars: ${text.length}`);
    assert.ok(text.includes(rank.title));
    assert.ok(text.includes('99,999'));
    const url = buildXShareUrl(99999, rank);
    assert.ok(url.startsWith('https://twitter.com/intent/tweet?text='));
  }
});

test('incident line picks the most share-worthy event of the run', () => {
  assert.equal(buildIncidentLine(emptyIncidents()), null);
  assert.equal(
    buildIncidentLine({ ...emptyIncidents(), josouFooled: 3 }),
    '女装男子に3回引っかかった'
  );
  assert.equal(
    buildIncidentLine({ ...emptyIncidents(), josouSpotted: 2, catRejected: 1 }),
    '女装男子を2人見抜いた'
  );
  assert.equal(
    buildIncidentLine({ ...emptyIncidents(), catRejected: 1 }),
    'ネコを弾いて実況を激怒させた'
  );
  assert.equal(
    buildIncidentLine({ ...emptyIncidents(), mineFooled: 2 }),
    '地雷に2回引っかかった'
  );
  const rank = getRankForScore(5000);
  const text = buildXShareText(5000, rank, '女装男子に3回引っかかった');
  assert.ok(text.includes('女装男子に3回引っかかった'));
  assert.ok(text.length <= 100);
});

test('generator avoids comments listed in the avoid set', () => {
  const rng = makeSeededRng(7);
  const all = new Set(COMMENTS_BY_ARCHETYPE.attractive);
  const first = generateProfileCard(10, rng, 'attractive');
  all.delete(first.comment);
  // Avoid every attractive comment except one: generator must land on it.
  const card = generateProfileCard(10, rng, 'attractive', undefined, all);
  assert.equal(card.comment, first.comment);
});
