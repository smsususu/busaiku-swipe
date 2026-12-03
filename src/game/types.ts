export type Archetype =
  | 'ugly'
  | 'attractive'
  | 'mine'
  | 'gem'
  | 'gold'
  | 'cat'
  | 'josou';

export type SwipeDirection = 'left' | 'right';

export type Gender = 'male' | 'female' | 'cat';

export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type GameOverReason = 'timeup' | 'hearts';

export type RankId = 'D' | 'C' | 'B' | 'A' | 'S';

export interface RankInfo {
  id: RankId;
  title: string;
  comment: string;
  minScore: number;
  accentColor: string;
}

export interface FaceGenes {
  seed: number;
  archetype: Archetype;
  gender: Gender;
  visualTier: 'ugly' | 'attractive' | 'gold' | 'cat';
  skinIdx: number;
  hairStyleIdx: number;
  hairColorIdx: number;
  eyeIdx: number;
  browIdx: number;
  noseIdx: number;
  mouthIdx: number;
  headShapeIdx: number;
  accessoryIdx: number;
  outfitColorIdx: number;
  bgIdx: number;
  catCoatIdx: number;
  catCollarIdx: number;
  /** Cross-dressing man (josou archetype): drawn as a woman, with subtle tells. */
  isJosou?: boolean;
}

export interface ProfileCard {
  id: string;
  archetype: Archetype;
  gender: Gender;
  name: string;
  age: number;
  occupation: string;
  hobby: string;
  comment: string;
  correctDirection: SwipeDirection;
  face: FaceGenes;
}

export type CommentaryScene =
  | 'game_start'
  | 'correct_ugly'
  | 'correct_attractive'
  | 'correct_mine'
  | 'correct_gem'
  | 'correct_gold'
  | 'correct_cat'
  | 'correct_josou'
  | 'miss_josou'
  | 'miss_ugly'
  | 'miss_attractive'
  | 'miss_mine'
  | 'miss_gem'
  | 'miss_gold'
  | 'miss_cat'
  | 'fever_start';

export interface JudgeInput {
  card: ProfileCard;
  direction: SwipeDirection;
  decisionMs: number;
  currentScore: number;
  currentCombo: number;
  maxCombo: number;
  hearts: number;
  timeLeft: number;
  feverRemaining: number;
}

export interface JudgeResult {
  isCorrect: boolean;
  pointsEarned: number;
  basePoints: number;
  speedBonus: number;
  comboMultiplier: number;
  feverMultiplier: number;
  newScore: number;
  newCombo: number;
  newMaxCombo: number;
  newHearts: number;
  newTimeLeft: number;
  timeDelta: number;
  feverTriggered: boolean;
  newFeverRemaining: number;
  commentaryScene: CommentaryScene;
  isGameOver: boolean;
  gameOverReason: GameOverReason | null;
}

export interface RunIncidents {
  josouFooled: number;
  josouSpotted: number;
  catRejected: number;
  mineFooled: number;
  goldMatched: number;
}

export interface RunStats {
  score: number;
  totalJudged: number;
  correctCount: number;
  maxCombo: number;
  correctlyEliminated: number;
  matchedCount: number;
  gameOverReason: GameOverReason;
  isNewRecord: boolean;
  incidents: RunIncidents;
}

export interface BestRecord {
  highScore: number;
  rankId: RankId;
  rankTitle: string;
}
