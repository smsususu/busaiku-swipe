import { FaceGenes } from './types';

// 32x32 procedural pixel art face generator — zero external images.

const GRID = 32;

const ATTRACTIVE_BG = ['#FCE7F3', '#E0F2FE', '#FEF3C7', '#ECFDF5', '#EDE9FE', '#FFE4E6'];
const UGLY_BG = ['#E7E5E4', '#E2E8F0', '#F5F5DC', '#E4E4E7', '#ECE5D8', '#DDE5E7'];
const CAT_BG = ['#FFF1F2', '#FEF9C3', '#ECFDF5', '#E0F2FE', '#F3E8FF', '#FFEDD5'];

const ATTRACTIVE_SKIN: [string, string, string][] = [
  ['#FFE0C8', '#F2BE9B', '#FFB3BA'],
  ['#FFDEC2', '#EBB38E', '#FFA8B5'],
  ['#F9D4B4', '#E3AC84', '#F8A5B0'],
  ['#FFE6D4', '#F0C6AD', '#FFB8C6'],
  ['#F3C8A4', '#DBA27A', '#F29DA8'],
  ['#FFDBC0', '#E8B18B', '#FFA6B4'],
];

const UGLY_SKIN: [string, string, string][] = [
  ['#F2D2B4', '#D1A682', '#D97B7B'],
  ['#E8CEB0', '#C49F7E', '#C98574'],
  ['#F5D8C0', '#D4A88B', '#E57373'],
  ['#DFC8AA', '#B89B7A', '#B5846F'],
  ['#F4C8B4', '#CF9681', '#E06666'],
  ['#E9D6BE', '#BFA88B', '#C9897C'],
];

const HAIR_COLORS: [string, string, string][] = [
  ['#1E1B18', '#38322E', '#57504A'], // Jet black
  ['#3B2618', '#5C3D28', '#825B3E'], // Dark brown
  ['#5E3A24', '#855538', '#AD7854'], // Chestnut
  ['#2A303C', '#434C5E', '#67748C'], // Ash blue-black
  ['#7C4B2A', '#A86E44', '#D1996A'], // Caramel
  ['#4A2535', '#733B52', '#9C5C77'], // Burgundy
  ['#8C6A32', '#BA914B', '#E0BE77'], // Honey blonde
];

const OUTFIT_COLORS: [string, string][] = [
  ['#1E293B', '#334155'],
  ['#BE123C', '#E11D48'],
  ['#0F766E', '#14B8A6'],
  ['#3730A3', '#4F46E5'],
  ['#B45309', '#D97706'],
  ['#475569', '#64748B'],
  ['#7E22CE', '#9333EA'],
  ['#15803D', '#22C55E'],
];

interface CatCoat {
  main: string;
  shade: string;
  patch: string;
  belly: string;
  eye: string;
}

const CAT_COATS: CatCoat[] = [
  { main: '#F59E0B', shade: '#D97706', patch: '#B45309', belly: '#FFF7ED', eye: '#15803D' }, // 茶トラ
  { main: '#FFFFFF', shade: '#E2E8F0', patch: '#F97316', belly: '#FFFFFF', eye: '#D97706' }, // 三毛
  { main: '#94A3B8', shade: '#64748B', patch: '#475569', belly: '#F8FAFC', eye: '#0284C7' }, // サバトラ
  { main: '#27272A', shade: '#18181B', patch: '#3F3F46', belly: '#27272A', eye: '#FACC15' }, // 黒猫
  { main: '#FAFAF9', shade: '#E7E5E4', patch: '#F5F5F4', belly: '#FFFFFF', eye: '#38BDF8' }, // 白猫
  { main: '#1F2937', shade: '#111827', patch: '#1F2937', belly: '#FFFFFF', eye: '#22C55E' }, // ハチワレ
];

const CAT_COLLARS = ['#EF4444', '#EC4899', '#3B82F6', '#10B981', '#8B5CF6'];

function createPixelHelper(ctx: CanvasRenderingContext2D, scale: number) {
  const px = (x: number, y: number, color: string) => {
    if (x < 0 || x >= GRID || y < 0 || y >= GRID) return;
    ctx.fillStyle = color;
    ctx.fillRect(x * scale, y * scale, scale, scale);
  };
  const rect = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x * scale, y * scale, w * scale, h * scale);
  };
  return { px, rect };
}

function drawSparkle(
  px: (x: number, y: number, c: string) => void,
  cx: number,
  cy: number,
  color: string,
  big = false
) {
  px(cx, cy, '#FFFFFF');
  px(cx - 1, cy, color);
  px(cx + 1, cy, color);
  px(cx, cy - 1, color);
  px(cx, cy + 1, color);
  if (big) {
    px(cx - 2, cy, color);
    px(cx + 2, cy, color);
    px(cx, cy - 2, color);
    px(cx, cy + 2, color);
  }
}

function drawCatPortrait(
  ctx: CanvasRenderingContext2D,
  genes: FaceGenes,
  scale: number,
  tick: number
) {
  const { px, rect } = createPixelHelper(ctx, scale);
  const bg = CAT_BG[genes.bgIdx % CAT_BG.length];
  const coat = CAT_COATS[genes.catCoatIdx % CAT_COATS.length];
  const collar = CAT_COLLARS[genes.catCollarIdx % CAT_COLLARS.length];
  const isTuxedo = genes.catCoatIdx % CAT_COATS.length === 5;
  const isCalico = genes.catCoatIdx % CAT_COATS.length === 1;
  const isTabby = genes.catCoatIdx % CAT_COATS.length === 0 || genes.catCoatIdx % CAT_COATS.length === 2;

  rect(0, 0, GRID, GRID, bg);
  // Subtle corner dot pattern
  for (let y = 2; y < GRID; y += 6) {
    for (let x = 2; x < GRID; x += 6) {
      px(x, y, 'rgba(255,255,255,0.75)');
    }
  }

  // Body & shoulders
  rect(9, 24, 14, 8, coat.main);
  rect(11, 25, 10, 7, coat.belly);
  rect(8, 26, 1, 6, coat.shade);
  rect(23, 26, 1, 6, coat.shade);

  // Ears outer
  for (let i = 0; i < 6; i++) {
    rect(7 + i, 5 + i, 6 - i, 1, coat.main);
    rect(19, 5 + i, 6 - i, 1, coat.main);
  }
  // Left ear crisp triangle
  rect(7, 6, 5, 5, coat.main);
  rect(8, 5, 3, 2, coat.main);
  rect(8, 7, 3, 3, '#FDA4AF'); // inner pink
  // Right ear crisp triangle
  rect(20, 6, 5, 5, coat.main);
  rect(21, 5, 3, 2, coat.main);
  rect(21, 7, 3, 3, '#FDA4AF');

  // Cute round cat head
  rect(8, 10, 16, 13, coat.main);
  rect(7, 12, 18, 9, coat.main);
  rect(9, 9, 14, 15, coat.main);
  // Subtle lower cheek fluff
  rect(6, 15, 20, 5, coat.main);
  // Head outline accents
  rect(9, 9, 14, 1, coat.shade);
  rect(9, 23, 14, 1, coat.shade);

  // Coat markings
  if (isTabby) {
    // M forehead stripes
    rect(15, 10, 2, 3, coat.patch);
    rect(12, 10, 1, 2, coat.patch);
    rect(19, 10, 1, 2, coat.patch);
    // Cheek stripes
    rect(7, 16, 2, 1, coat.patch);
    rect(7, 18, 2, 1, coat.patch);
    rect(23, 16, 2, 1, coat.patch);
    rect(23, 18, 2, 1, coat.patch);
  } else if (isCalico) {
    rect(8, 9, 6, 5, '#F97316');
    rect(19, 10, 5, 4, '#27272A');
    rect(7, 18, 4, 3, '#27272A');
  } else if (isTuxedo) {
    // White inverted V muzzle & chin
    rect(13, 17, 6, 7, '#FFFFFF');
    rect(11, 19, 10, 4, '#FFFFFF');
    rect(15, 15, 2, 3, '#FFFFFF');
  }

  // Big glossy cat eyes
  const drawCatEye = (ex: number, ey: number) => {
    rect(ex, ey, 3, 3, coat.eye);
    rect(ex + 1, ey, 1, 3, '#111827'); // pupil
    px(ex, ey, '#FFFFFF'); // catchlight
    px(ex + 2, ey + 2, '#FFFFFF');
  };
  drawCatEye(10, 14);
  drawCatEye(19, 14);

  // Rosy cheeks
  rect(8, 18, 2, 1, '#FDA4AF');
  rect(22, 18, 2, 1, '#FDA4AF');

  // Pink triangular nose
  rect(15, 18, 2, 1, '#FB7185');

  // Classic ω cat mouth
  px(14, 19, '#3F3F46');
  px(15, 20, '#3F3F46');
  px(16, 20, '#3F3F46');
  px(17, 19, '#3F3F46');
  px(13, 20, '#3F3F46');
  px(18, 20, '#3F3F46');

  // Whiskers
  rect(3, 17, 4, 1, '#71717A');
  rect(3, 19, 4, 1, '#71717A');
  rect(25, 17, 4, 1, '#71717A');
  rect(25, 19, 4, 1, '#71717A');

  // Collar + shiny golden bell
  rect(10, 24, 12, 2, collar);
  rect(15, 25, 2, 2, '#FACC15');
  px(15, 25, '#FEF08A');

  // Floating pixel heart / paw sparkle
  const bob = tick % 2 === 0 ? 0 : 1;
  px(4, 6 + bob, '#FB7185');
  px(6, 6 + bob, '#FB7185');
  rect(4, 7 + bob, 3, 1, '#FB7185');
  px(5, 8 + bob, '#FB7185');
  drawSparkle(px, 27, 7 - bob, '#FBBF24', false);
}

function drawAttractiveOrGoldPortrait(
  ctx: CanvasRenderingContext2D,
  genes: FaceGenes,
  scale: number,
  tick: number
) {
  const { px, rect } = createPixelHelper(ctx, scale);
  const isGold = genes.visualTier === 'gold';
  const isFemale = genes.gender === 'female';

  const bg = isGold ? '#FEF3C7' : ATTRACTIVE_BG[genes.bgIdx % ATTRACTIVE_BG.length];
  const [skin, skinShade, blush] = isGold
    ? ['#FFF3B0', '#EAB308', '#FDE047']
    : ATTRACTIVE_SKIN[genes.skinIdx % ATTRACTIVE_SKIN.length];
  const [hairDark, hairMid, hairLight] = isGold
    ? ['#B45309', '#F59E0B', '#FEF08A']
    : HAIR_COLORS[genes.hairColorIdx % HAIR_COLORS.length];
  const [outfitDark, outfitLight] = isGold
    ? ['#92400E', '#F59E0B']
    : OUTFIT_COLORS[genes.outfitColorIdx % OUTFIT_COLORS.length];

  // Background
  rect(0, 0, GRID, GRID, bg);
  if (isGold) {
    // Radiant golden aura stripes
    rect(2, 2, 28, 28, '#FDE68A');
    rect(5, 5, 22, 22, '#FEF9C3');
  } else {
    // Soft studio glow ring
    rect(4, 4, 24, 24, 'rgba(255,255,255,0.45)');
  }

  // Back hair for long/medium female styles
  const hairStyle = genes.hairStyleIdx % 6;
  if (isFemale && hairStyle <= 3) {
    rect(7, 9, 18, 18, hairDark);
    rect(6, 12, 20, 14, hairMid);
    rect(8, 24, 16, 4, hairDark);
  } else if (isFemale && hairStyle === 4) {
    // High ponytail bun in back
    rect(12, 2, 8, 5, hairDark);
    rect(13, 3, 6, 3, hairMid);
  }

  // Shoulders & stylish outfit
  rect(7, 25, 18, 7, outfitDark);
  rect(9, 25, 14, 7, outfitLight);
  // Crisp collar / V-neck
  rect(13, 24, 6, 3, skinShade);
  rect(14, 23, 4, 3, skin);
  rect(12, 25, 2, 3, '#FFFFFF');
  rect(18, 25, 2, 3, '#FFFFFF');
  if (isGold) {
    // Golden bowtie
    rect(14, 26, 4, 2, '#FEF08A');
    px(15, 26, '#B45309');
  }

  // Neck
  rect(14, 21, 4, 4, skinShade);
  rect(14, 21, 4, 2, skin);

  // Ears
  rect(8, 14, 2, 4, skinShade);
  rect(22, 14, 2, 4, skinShade);

  // Balanced handsome/pretty oval head
  rect(10, 8, 12, 14, skin);
  rect(9, 10, 14, 10, skin);
  rect(11, 21, 10, 2, skin);
  rect(13, 22, 6, 1, skin);
  // Subtle jaw shading
  px(10, 20, skinShade);
  px(21, 20, skinShade);
  rect(13, 22, 6, 1, skinShade);

  // Soft blush
  rect(10, 17, 2, 1, blush);
  rect(20, 17, 2, 1, blush);

  // Eyes (bright, sparkling, well-proportioned)
  const eyeStyle = genes.eyeIdx % 4;
  const eyeColor = isGold ? '#B45309' : '#1E293B';
  if (eyeStyle === 0) {
    // Sparkling anime eyes
    rect(11, 14, 3, 3, eyeColor);
    rect(18, 14, 3, 3, eyeColor);
    px(11, 14, '#FFFFFF');
    px(18, 14, '#FFFFFF');
    px(13, 16, '#93C5FD');
    px(20, 16, '#93C5FD');
  } else if (eyeStyle === 1) {
    // Sleek cool eyes
    rect(11, 14, 3, 2, eyeColor);
    rect(18, 14, 3, 2, eyeColor);
    px(11, 14, '#FFFFFF');
    px(18, 14, '#FFFFFF');
    rect(11, 13, 3, 1, hairDark);
    rect(18, 13, 3, 1, hairDark);
  } else if (eyeStyle === 2) {
    // Warm happy smiling eyes
    rect(11, 14, 3, 1, eyeColor);
    px(11, 15, eyeColor);
    px(13, 15, eyeColor);
    rect(18, 14, 3, 1, eyeColor);
    px(18, 15, eyeColor);
    px(20, 15, eyeColor);
  } else {
    // Clear expressive eyes with lashes
    rect(11, 14, 3, 2, '#FFFFFF');
    rect(18, 14, 3, 2, '#FFFFFF');
    rect(12, 14, 2, 2, eyeColor);
    rect(19, 14, 2, 2, eyeColor);
    px(12, 14, '#FFFFFF');
    px(19, 14, '#FFFFFF');
    px(10, 14, hairDark);
    px(21, 14, hairDark);
  }

  // Clean eyebrows
  rect(11, 12, 3, 1, hairDark);
  rect(18, 12, 3, 1, hairDark);

  // Subtle refined nose
  px(15, 17, skinShade);
  px(16, 17, skinShade);

  // Pleasant mouth
  const mouthStyle = genes.mouthIdx % 4;
  const lipColor = isFemale ? '#F43F5E' : '#B45353';
  if (mouthStyle === 0) {
    // Warm smile
    rect(14, 19, 4, 1, lipColor);
    px(13, 19, skinShade);
    px(18, 19, skinShade);
  } else if (mouthStyle === 1) {
    // Bright open grin
    rect(14, 19, 4, 2, '#FFFFFF');
    rect(14, 19, 4, 1, lipColor);
    px(13, 19, lipColor);
    px(18, 19, lipColor);
  } else if (mouthStyle === 2) {
    // Confident slight smirk
    rect(14, 19, 3, 1, lipColor);
    px(17, 18, lipColor);
  } else {
    // Gentle rosy smile
    rect(14, 19, 4, 1, lipColor);
    rect(15, 20, 2, 1, '#FDA4AF');
  }

  // Front hair & bangs
  rect(9, 6, 14, 4, hairDark);
  rect(8, 8, 16, 4, hairMid);
  // Glossy hair highlight strip
  rect(10, 8, 4, 1, hairLight);
  rect(16, 8, 5, 1, hairLight);

  if (hairStyle === 0) {
    // Stylish airy bangs
    rect(9, 10, 3, 3, hairMid);
    rect(13, 10, 3, 2, hairMid);
    rect(17, 10, 3, 3, hairMid);
    rect(21, 10, 2, 4, hairDark);
  } else if (hairStyle === 1) {
    // Sleek side-swept part
    rect(9, 10, 6, 2, hairMid);
    rect(16, 10, 7, 3, hairMid);
    rect(8, 10, 2, 5, hairDark);
    rect(22, 10, 2, 5, hairDark);
  } else if (hairStyle === 2) {
    // Fluffy mash / bob
    rect(8, 9, 16, 3, hairMid);
    rect(8, 11, 2, 6, hairDark);
    rect(22, 11, 2, 6, hairDark);
    rect(11, 11, 2, 1, hairDark);
    rect(15, 11, 2, 1, hairDark);
    rect(19, 11, 2, 1, hairDark);
  } else if (hairStyle === 3) {
    // Center part (cool)
    rect(9, 9, 5, 3, hairMid);
    rect(18, 9, 5, 3, hairMid);
    rect(8, 11, 2, 5, hairDark);
    rect(22, 11, 2, 5, hairDark);
  } else {
    // Clean short / up-do
    rect(10, 5, 12, 2, hairDark);
    rect(9, 7, 14, 3, hairMid);
    rect(11, 10, 3, 2, hairMid);
    rect(18, 10, 3, 2, hairMid);
  }

  // Stylish accessories
  const acc = genes.accessoryIdx % 6;
  if (isGold) {
    // Golden Crown!
    rect(11, 3, 10, 3, '#F59E0B');
    rect(11, 2, 2, 2, '#FACC15');
    rect(15, 1, 2, 3, '#FACC15');
    rect(19, 2, 2, 2, '#FACC15');
    px(15, 4, '#EF4444'); // ruby gem
    px(12, 4, '#38BDF8');
    px(19, 4, '#38BDF8');
  } else if (acc === 0) {
    // Sleek thin glasses
    rect(10, 14, 5, 1, '#334155');
    rect(17, 14, 5, 1, '#334155');
    rect(10, 16, 5, 1, '#334155');
    rect(17, 16, 5, 1, '#334155');
    px(10, 15, '#334155');
    px(14, 15, '#334155');
    px(15, 15, '#334155');
    px(16, 15, '#334155');
    px(17, 15, '#334155');
    px(21, 15, '#334155');
  } else if (acc === 1 && isFemale) {
    // Pearl earrings
    px(8, 18, '#FFFFFF');
    px(23, 18, '#FFFFFF');
  } else if (acc === 2) {
    // Subtle beauty mark
    px(19, 18, '#57534E');
  } else if (acc === 3 && isFemale) {
    // Chic hairclip
    rect(20, 9, 3, 1, '#F43F5E');
    px(21, 9, '#FFE4E6');
  }

  // Josou tells: a slate-blue beard shadow across the jaw and chin, plus
  // a distinct Adam's apple. Subtle at a glance, clear when you look —
  // spotting them is part of the game.
  if (genes.isJosou) {
    for (let x = 11; x <= 20; x++) {
      px(x, 21, 'rgba(71,85,105,0.65)');
      if (x % 2 === 0) px(x, 22, 'rgba(71,85,105,0.55)');
      if (x >= 13 && x <= 18) px(x, 20, 'rgba(71,85,105,0.45)');
    }
    px(12, 22, 'rgba(71,85,105,0.55)');
    px(19, 22, 'rgba(71,85,105,0.55)');
    // Adam's apple: a bump on the neck with a shadow under it
    rect(14, 23, 4, 1, skinShade);
    px(15, 24, skinShade);
    px(16, 24, skinShade);
  }

  // Sparkles!
  if (isGold) {
    const s = tick % 2 === 0;
    drawSparkle(px, 5, 6, '#F59E0B', s);
    drawSparkle(px, 26, 8, '#F59E0B', !s);
    drawSparkle(px, 6, 22, '#FACC15', !s);
    drawSparkle(px, 26, 21, '#FACC15', s);
  } else {
    drawSparkle(px, 26, 7, '#F472B6', false);
  }
}

function drawUglyOrGemPortrait(
  ctx: CanvasRenderingContext2D,
  genes: FaceGenes,
  scale: number
) {
  const { px, rect } = createPixelHelper(ctx, scale);
  const [skin, skinShade, blush] = UGLY_SKIN[genes.skinIdx % UGLY_SKIN.length];
  const [hairDark, hairMid] = HAIR_COLORS[genes.hairColorIdx % HAIR_COLORS.length];
  const [outfitDark, outfitLight] = OUTFIT_COLORS[genes.outfitColorIdx % OUTFIT_COLORS.length];
  const bg = UGLY_BG[genes.bgIdx % UGLY_BG.length];

  rect(0, 0, GRID, GRID, bg);

  // Sloppy stretched t-shirt / tracksuit
  rect(6, 25, 20, 7, outfitDark);
  rect(8, 26, 16, 6, outfitLight);
  rect(13, 25, 6, 2, skinShade); // stretched neckband

  // Neck
  rect(13, 22, 6, 4, skinShade);

  // Exaggerated head shapes (5 funny shapes!)
  const shape = genes.headShapeIdx % 5;
  if (shape === 0) {
    // Giant square jaw
    rect(8, 8, 16, 15, skin);
    rect(7, 16, 18, 7, skin);
    rect(8, 22, 16, 1, skinShade);
  } else if (shape === 1) {
    // Pear-shaped chubby cheeks
    rect(10, 7, 12, 8, skin);
    rect(7, 14, 18, 9, skin);
    rect(8, 22, 16, 1, skinShade);
  } else if (shape === 2) {
    // Extra-long horse face
    rect(10, 5, 12, 19, skin);
    rect(11, 23, 10, 1, skinShade);
  } else if (shape === 3) {
    // Huge forehead + tiny chin
    rect(7, 6, 18, 11, skin);
    rect(9, 17, 14, 4, skin);
    rect(12, 21, 8, 2, skin);
  } else {
    // Bumpy asymmetric potato head
    rect(8, 8, 15, 14, skin);
    rect(7, 11, 17, 9, skin);
    rect(10, 21, 13, 2, skin);
  }

  // Big sticking-out ears
  rect(6, 13, 2, 5, skinShade);
  rect(24, 13, 2, 5, skinShade);
  px(6, 15, skin);
  px(25, 15, skin);

  // Stubble or skin blotches for extra comedic texture
  if (genes.gender === 'male' && genes.seed % 2 === 0) {
    for (let x = 10; x <= 21; x += 2) {
      px(x, 21, '#78716C');
      px(x + 1, 22, '#78716C');
    }
  }

  // Funny exaggerated eyes (6 distinct pools)
  const eye = genes.eyeIdx % 6;
  if (eye === 0) {
    // Crossed eyes (寄り目)
    rect(10, 13, 4, 3, '#FFFFFF');
    rect(18, 13, 4, 3, '#FFFFFF');
    rect(13, 14, 1, 2, '#111827');
    rect(18, 14, 1, 2, '#111827');
  } else if (eye === 1) {
    // Tiny dot eyes super far apart
    px(9, 14, '#111827');
    px(22, 14, '#111827');
    rect(9, 15, 2, 1, skinShade);
    rect(21, 15, 2, 1, skinShade);
  } else if (eye === 2) {
    // Wildly asymmetrical giant + tiny eye
    rect(9, 12, 5, 5, '#FFFFFF');
    rect(11, 14, 2, 2, '#111827');
    px(10, 13, '#EF4444'); // bloodshot speck
    rect(19, 14, 2, 1, '#111827');
  } else if (eye === 3) {
    // Sleepy droopy half-lidded eyes with heavy dark bags
    rect(10, 13, 4, 2, skinShade);
    rect(10, 15, 4, 1, '#111827');
    rect(18, 13, 4, 2, skinShade);
    rect(18, 15, 4, 1, '#111827');
    rect(10, 16, 4, 1, '#7C6F82'); // eye bags
    rect(18, 16, 4, 1, '#7C6F82');
  } else if (eye === 4) {
    // Bulging shocked eyes
    rect(9, 12, 5, 4, '#FFFFFF');
    rect(18, 12, 5, 4, '#FFFFFF');
    px(11, 14, '#111827');
    px(20, 14, '#111827');
    rect(9, 11, 5, 1, '#78716C');
    rect(18, 11, 5, 1, '#78716C');
  } else {
    // Slanted suspicious squint
    rect(10, 14, 4, 1, '#111827');
    px(13, 15, '#111827');
    rect(18, 14, 4, 1, '#111827');
    px(18, 15, '#111827');
  }

  // Eyebrows (unibrow, giant bushy, slanted, missing!)
  const brow = genes.browIdx % 5;
  if (brow === 0) {
    // Thick unibrow (一本眉)
    rect(9, 11, 14, 2, hairDark);
  } else if (brow === 1) {
    // Giant caterpillar brows
    rect(9, 10, 5, 2, hairDark);
    rect(18, 10, 5, 2, hairDark);
  } else if (brow === 2) {
    // Droopy sad brows
    px(9, 12, hairDark);
    rect(10, 11, 3, 1, hairDark);
    rect(19, 11, 3, 1, hairDark);
    px(22, 12, hairDark);
  } else if (brow === 3) {
    // Tiny floating high eyebrows
    rect(11, 9, 2, 1, hairDark);
    rect(19, 9, 2, 1, hairDark);
  }

  // Exaggerated Nose
  const nose = genes.noseIdx % 5;
  if (nose === 0) {
    // Huge red bulbous nose
    rect(14, 15, 4, 3, blush);
    rect(15, 15, 2, 2, '#FCA5A5');
  } else if (nose === 1) {
    // Big pig-like nostrils
    rect(14, 16, 4, 2, skinShade);
    px(14, 17, '#3F3F46');
    px(17, 17, '#3F3F46');
  } else if (nose === 2) {
    // Giant triangle nose
    rect(15, 14, 2, 4, skinShade);
    rect(14, 17, 4, 1, skinShade);
  } else if (nose === 3) {
    // Runny nose drip (鼻水!)
    rect(15, 16, 2, 2, skinShade);
    px(17, 18, '#93C5FD');
    px(17, 19, '#DBEAFE');
  } else {
    // Crooked L-nose
    rect(15, 15, 2, 3, skinShade);
    rect(17, 17, 2, 1, skinShade);
  }

  // Exaggerated Mouth
  const mouth = genes.mouthIdx % 6;
  if (mouth === 0) {
    // Crooked buck teeth (出っ歯)
    rect(12, 19, 8, 2, '#7F1D1D');
    rect(14, 19, 2, 2, '#FFFFFF');
    rect(17, 19, 1, 2, '#FFFFFF');
  } else if (mouth === 1) {
    // Oversized thick lips (たらこ唇)
    rect(12, 19, 8, 3, '#E11D48');
    rect(13, 20, 6, 1, '#FB7185');
  } else if (mouth === 2) {
    // Open drooling mouth
    rect(13, 19, 6, 3, '#450A0A');
    rect(14, 19, 4, 1, '#FFFFFF');
    px(18, 22, '#93C5FD');
    px(18, 23, '#BFDBFE');
  } else if (mouth === 3) {
    // Gap-toothed awkward grin
    rect(11, 19, 10, 2, '#3F3F46');
    px(12, 19, '#FFFFFF');
    px(14, 19, '#FFFFFF');
    px(17, 19, '#FFFFFF');
    px(19, 19, '#FFFFFF');
  } else if (mouth === 4) {
    // Wavy confused grimace
    px(12, 20, '#44403C');
    px(13, 19, '#44403C');
    px(14, 20, '#44403C');
    px(15, 19, '#44403C');
    px(16, 20, '#44403C');
    px(17, 19, '#44403C');
    px(18, 20, '#44403C');
  } else {
    // Sticking-out tongue
    rect(13, 19, 6, 1, '#44403C');
    rect(16, 20, 3, 2, '#FB7185');
  }

  // Ridiculous Hairstyles (7 hilarious styles!)
  const hair = genes.hairStyleIdx % 7;
  if (hair === 0) {
    // Barcode comb-over (バーコードハゲ)
    rect(8, 9, 2, 4, hairDark);
    rect(22, 9, 2, 4, hairDark);
    rect(10, 6, 12, 1, hairDark);
    rect(11, 8, 10, 1, hairDark);
    px(15, 7, '#FFFFFF'); // shiny scalp glare!
    px(16, 7, '#FFFFFF');
  } else if (hair === 1) {
    // Explosive bedhead (爆発寝癖)
    rect(7, 5, 18, 5, hairDark);
    rect(5, 7, 3, 4, hairMid);
    rect(24, 6, 3, 5, hairMid);
    rect(10, 3, 2, 3, hairDark);
    rect(16, 2, 3, 4, hairMid);
    rect(21, 4, 2, 3, hairDark);
  } else if (hair === 2) {
    // Crooked failed bowl cut (おかっぱ失敗)
    rect(7, 6, 18, 5, hairDark);
    rect(7, 11, 6, 2, hairMid);
    rect(14, 10, 5, 1, hairMid);
    rect(20, 11, 5, 3, hairDark);
  } else if (hair === 3) {
    // Giant pompadour (リーゼント)
    rect(8, 2, 15, 7, hairDark);
    rect(6, 4, 14, 4, hairMid);
    rect(8, 4, 6, 1, '#94A3B8');
    rect(22, 8, 2, 5, hairDark);
  } else if (hair === 4) {
    // 3 wispy lonely strands (波平スタイル)
    px(15, 4, hairDark);
    px(15, 5, hairDark);
    px(15, 6, hairDark);
    px(16, 5, hairDark);
    px(17, 4, hairDark);
    px(14, 5, hairDark);
    rect(8, 10, 1, 4, hairDark);
    rect(23, 10, 1, 4, hairDark);
  } else if (hair === 5) {
    // Giant lumpy afro
    rect(5, 3, 22, 8, hairDark);
    rect(4, 6, 24, 6, hairMid);
    rect(7, 2, 18, 3, hairDark);
  } else {
    // Greasy parted curtains + bald center
    rect(7, 7, 5, 9, hairDark);
    rect(20, 7, 5, 9, hairDark);
    rect(10, 6, 3, 2, hairMid);
    rect(19, 6, 3, 2, hairMid);
  }

  // Messy long side hair for female ugly/gem faces (bedhead strands)
  if (genes.gender === 'female') {
    rect(6, 10, 2, 13, hairMid);
    rect(24, 10, 2, 13, hairMid);
    px(6, 23, hairDark);
    px(25, 23, hairDark);
    px(7, 22, hairDark);
    px(24, 22, hairDark);
  }

  // Comedic accessories (mole with hair, bottle glasses, band-aid, pimple, sweat)
  const acc = genes.accessoryIdx % 6;
  if (acc === 0) {
    // Giant mole with stray hair (毛付きほくろ)
    rect(20, 18, 2, 2, '#292524');
    px(22, 19, '#292524');
    px(23, 18, '#292524');
  } else if (acc === 1) {
    // Swirly bottle-bottom glasses (ぐるぐるメガネ)
    rect(9, 12, 6, 5, '#1E293B');
    rect(17, 12, 6, 5, '#1E293B');
    rect(10, 13, 4, 3, '#E0F2FE');
    rect(18, 13, 4, 3, '#E0F2FE');
    px(11, 14, '#1E293B');
    px(12, 15, '#1E293B');
    px(19, 14, '#1E293B');
    px(20, 15, '#1E293B');
    rect(15, 14, 2, 1, '#1E293B');
  } else if (acc === 2) {
    // Band-aid across cheek
    rect(9, 17, 5, 2, '#FDE68A');
    rect(11, 17, 1, 2, '#F59E0B');
  } else if (acc === 3) {
    // Giant red pimple on forehead
    rect(19, 9, 2, 2, '#EF4444');
    px(19, 9, '#FEF08A');
  } else if (acc === 4) {
    // Awkward sweat drop
    px(23, 9, '#38BDF8');
    rect(22, 10, 3, 2, '#38BDF8');
    px(23, 10, '#E0F2FE');
  }
}

export function renderPortraitToCanvas(
  canvas: HTMLCanvasElement,
  genes: FaceGenes,
  tick = 0
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const size = canvas.width;
  const scale = Math.max(1, Math.floor(size / GRID));
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, size, size);

  if (genes.visualTier === 'cat') {
    drawCatPortrait(ctx, genes, scale, tick);
  } else if (genes.visualTier === 'attractive' || genes.visualTier === 'gold') {
    drawAttractiveOrGoldPortrait(ctx, genes, scale, tick);
  } else {
    drawUglyOrGemPortrait(ctx, genes, scale);
  }
}
