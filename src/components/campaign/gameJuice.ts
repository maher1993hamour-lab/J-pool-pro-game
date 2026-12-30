import {useEffect, useState} from 'react';

export type HeroSkinId =
  | 'classic'
  | 'neon_cyber'
  | 'solar_phoenix'
  | 'emerald_ninja'
  | 'cosmic_void'
  | 'royal_legend';

export interface HeroSkin {
  id: HeroSkinId;
  nameAr: string;
  nameEn: string;
  cost: number;
  emoji: string;
  primary: string;
  secondary: string;
  accent: string;
  glow: string;
  eyeColor: string;
  accessory: 'none' | 'visor' | 'flame' | 'headband' | 'halo' | 'crown';
}

export const HERO_SKINS: HeroSkin[] = [
  {
    id: 'classic',
    nameAr: 'JuzoorPlay كلاسيك',
    nameEn: 'JuzoorPlay Classic',
    cost: 0,
    emoji: '⭐',
    primary: '#38BDF8',
    secondary: '#F59E0B',
    accent: '#FDE68A',
    glow: 'rgba(56, 189, 248, 0.35)',
    eyeColor: '#0F172A',
    accessory: 'none',
  },
  {
    id: 'neon_cyber',
    nameAr: 'نيون سايبر',
    nameEn: 'Neon Cyber',
    cost: 60,
    emoji: '🤖',
    primary: '#06B6D4',
    secondary: '#EC4899',
    accent: '#67E8F9',
    glow: 'rgba(236, 72, 153, 0.42)',
    eyeColor: '#020617',
    accessory: 'visor',
  },
  {
    id: 'solar_phoenix',
    nameAr: 'عنقاء الشمس',
    nameEn: 'Solar Phoenix',
    cost: 120,
    emoji: '🔥',
    primary: '#F97316',
    secondary: '#FACC15',
    accent: '#FEF08A',
    glow: 'rgba(249, 115, 22, 0.48)',
    eyeColor: '#450A0A',
    accessory: 'flame',
  },
  {
    id: 'emerald_ninja',
    nameAr: 'نينجا الزمرد',
    nameEn: 'Emerald Ninja',
    cost: 200,
    emoji: '🥷',
    primary: '#10B981',
    secondary: '#2DD4BF',
    accent: '#A7F3D0',
    glow: 'rgba(16, 185, 129, 0.42)',
    eyeColor: '#064E3B',
    accessory: 'headband',
  },
  {
    id: 'cosmic_void',
    nameAr: 'فارس المجرة',
    nameEn: 'Cosmic Void',
    cost: 320,
    emoji: '🌌',
    primary: '#8B5CF6',
    secondary: '#38BDF8',
    accent: '#DDD6FE',
    glow: 'rgba(139, 92, 246, 0.5)',
    eyeColor: '#1E1B4B',
    accessory: 'halo',
  },
  {
    id: 'royal_legend',
    nameAr: 'الأسطورة الملكي',
    nameEn: 'Royal Legend',
    cost: 500,
    emoji: '👑',
    primary: '#F59E0B',
    secondary: '#FDE047',
    accent: '#FFFFFF',
    glow: 'rgba(250, 204, 21, 0.55)',
    eyeColor: '#0F172A',
    accessory: 'crown',
  },
];

export interface SkinStore {
  coins: number;
  totalEarned: number;
  unlocked: HeroSkinId[];
  selected: HeroSkinId;
}

const STORAGE_KEY = 'juzoor_game_skins_v1';
const EVENT_NAME = 'juzoor-skins-updated';

const DEFAULT_STORE: SkinStore = {
  coins: 0,
  totalEarned: 0,
  unlocked: ['classic'],
  selected: 'classic',
};

function notifyStoreUpdate(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(EVENT_NAME));
  }
}

export function loadSkinStore(): SkinStore {
  if (typeof window === 'undefined') return {...DEFAULT_STORE};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {...DEFAULT_STORE};
    const parsed = JSON.parse(raw) as Partial<SkinStore>;
    const unlockedSet = new Set<HeroSkinId>(['classic']);
    if (Array.isArray(parsed.unlocked)) {
      for (const id of parsed.unlocked) {
        if (HERO_SKINS.some((s) => s.id === id)) unlockedSet.add(id);
      }
    }
    const unlocked = Array.from(unlockedSet);
    const selected: HeroSkinId =
      parsed.selected && unlockedSet.has(parsed.selected) ? parsed.selected : 'classic';
    return {
      coins: typeof parsed.coins === 'number' && parsed.coins >= 0 ? Math.floor(parsed.coins) : 0,
      totalEarned:
        typeof parsed.totalEarned === 'number' && parsed.totalEarned >= 0
          ? Math.floor(parsed.totalEarned)
          : 0,
      unlocked,
      selected,
    };
  } catch {
    return {...DEFAULT_STORE};
  }
}

export function saveSkinStore(store: SkinStore): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    notifyStoreUpdate();
  } catch {
    // ignore storage quota errors
  }
}

export function earnGameCoins(amount: number): number {
  const safe = Math.max(0, Math.floor(amount));
  if (safe <= 0) return loadSkinStore().coins;
  const store = loadSkinStore();
  store.coins += safe;
  store.totalEarned += safe;
  saveSkinStore(store);
  return store.coins;
}

export function unlockSkin(skinId: HeroSkinId): boolean {
  const skin = HERO_SKINS.find((s) => s.id === skinId);
  if (!skin) return false;
  const store = loadSkinStore();
  if (store.unlocked.includes(skinId)) {
    store.selected = skinId;
    saveSkinStore(store);
    return true;
  }
  if (store.coins < skin.cost) return false;
  store.coins -= skin.cost;
  store.unlocked.push(skinId);
  store.selected = skinId;
  saveSkinStore(store);
  return true;
}

export function selectSkin(skinId: HeroSkinId): boolean {
  const store = loadSkinStore();
  if (!store.unlocked.includes(skinId)) return false;
  store.selected = skinId;
  saveSkinStore(store);
  return true;
}

export function getActiveSkin(): HeroSkin {
  const store = loadSkinStore();
  return HERO_SKINS.find((s) => s.id === store.selected) ?? HERO_SKINS[0];
}

export function useSkinStore(): {
  store: SkinStore;
  activeSkin: HeroSkin;
  buyOrSelect: (id: HeroSkinId) => boolean;
} {
  const [store, setStore] = useState<SkinStore>(() => loadSkinStore());

  useEffect(() => {
    const sync = () => setStore(loadSkinStore());
    window.addEventListener(EVENT_NAME, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT_NAME, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const activeSkin = HERO_SKINS.find((s) => s.id === store.selected) ?? HERO_SKINS[0];

  const buyOrSelect = (id: HeroSkinId) => {
    const current = loadSkinStore();
    if (current.unlocked.includes(id)) {
      return selectSkin(id);
    }
    return unlockSkin(id);
  };

  return {store, activeSkin, buyOrSelect};
}

// ============================================================
// Dynamic Biome Palettes (shifts every 15 levels)
// ============================================================
export interface BiomePalette {
  tier: number;
  labelAr: string;
  labelEn: string;
  topColor: string;
  midColor: string;
  bottomColor: string;
  orbA: string;
  orbB: string;
  gridColor: string;
  starColor: string;
  accentColor: string;
  hillColor: string;
  cssGradient: string;
}

export const BIOME_PALETTES: BiomePalette[] = [
  {
    tier: 0,
    labelAr: 'السديم العميق',
    labelEn: 'Deep Nebula',
    topColor: '#050918',
    midColor: '#0B1633',
    bottomColor: '#13244B',
    orbA: 'rgba(56, 189, 248, 0.16)',
    orbB: 'rgba(139, 92, 246, 0.14)',
    gridColor: 'rgba(56, 189, 248, 0.08)',
    starColor: 'rgba(226, 232, 240, 0.55)',
    accentColor: '#38BDF8',
    hillColor: 'rgba(15, 29, 64, 0.72)',
    cssGradient: 'from-[#060B1E] via-[#0B1633] to-[#13244B]',
  },
  {
    tier: 1,
    labelAr: 'سينث منتصف الليل',
    labelEn: 'Midnight Synth',
    topColor: '#0C0620',
    midColor: '#1B0C3B',
    bottomColor: '#2E104A',
    orbA: 'rgba(236, 72, 153, 0.18)',
    orbB: 'rgba(56, 189, 248, 0.14)',
    gridColor: 'rgba(236, 72, 153, 0.1)',
    starColor: 'rgba(244, 114, 182, 0.55)',
    accentColor: '#EC4899',
    hillColor: 'rgba(35, 13, 66, 0.75)',
    cssGradient: 'from-[#0C0620] via-[#1B0C3B] to-[#2E104A]',
  },
  {
    tier: 2,
    labelAr: 'غروب الحمم',
    labelEn: 'Sunset Magma',
    topColor: '#14060E',
    midColor: '#290D18',
    bottomColor: '#451412',
    orbA: 'rgba(249, 115, 22, 0.18)',
    orbB: 'rgba(244, 63, 94, 0.16)',
    gridColor: 'rgba(251, 146, 60, 0.09)',
    starColor: 'rgba(254, 215, 170, 0.55)',
    accentColor: '#F97316',
    hillColor: 'rgba(56, 16, 20, 0.74)',
    cssGradient: 'from-[#14060E] via-[#290D18] to-[#451412]',
  },
  {
    tier: 3,
    labelAr: 'أطلال الزمرد',
    labelEn: 'Emerald Ruins',
    topColor: '#031214',
    midColor: '#072226',
    bottomColor: '#0D3732',
    orbA: 'rgba(16, 185, 129, 0.18)',
    orbB: 'rgba(45, 212, 191, 0.13)',
    gridColor: 'rgba(52, 211, 153, 0.09)',
    starColor: 'rgba(167, 243, 208, 0.55)',
    accentColor: '#10B981',
    hillColor: 'rgba(8, 43, 40, 0.76)',
    cssGradient: 'from-[#031214] via-[#072226] to-[#0D3732]',
  },
  {
    tier: 4,
    labelAr: 'شفق القطب',
    labelEn: 'Arctic Aurora',
    topColor: '#050F1F',
    midColor: '#0A223D',
    bottomColor: '#103552',
    orbA: 'rgba(45, 212, 191, 0.18)',
    orbB: 'rgba(125, 211, 252, 0.16)',
    gridColor: 'rgba(125, 211, 252, 0.1)',
    starColor: 'rgba(224, 242, 254, 0.65)',
    accentColor: '#2DD4BF',
    hillColor: 'rgba(12, 42, 66, 0.7)',
    cssGradient: 'from-[#050F1F] via-[#0A223D] to-[#103552]',
  },
  {
    tier: 5,
    labelAr: 'طوكيو سايبر',
    labelEn: 'Cyber Tokyo',
    topColor: '#090617',
    midColor: '#171036',
    bottomColor: '#23174E',
    orbA: 'rgba(168, 85, 247, 0.2)',
    orbB: 'rgba(250, 204, 21, 0.12)',
    gridColor: 'rgba(192, 132, 252, 0.1)',
    starColor: 'rgba(233, 213, 255, 0.58)',
    accentColor: '#A855F7',
    hillColor: 'rgba(26, 17, 58, 0.78)',
    cssGradient: 'from-[#090617] via-[#171036] to-[#23174E]',
  },
  {
    tier: 6,
    labelAr: 'واحة الذهب',
    labelEn: 'Golden Oasis',
    topColor: '#120C05',
    midColor: '#261A09',
    bottomColor: '#3B280D',
    orbA: 'rgba(245, 158, 11, 0.2)',
    orbB: 'rgba(253, 224, 71, 0.13)',
    gridColor: 'rgba(251, 191, 36, 0.09)',
    starColor: 'rgba(254, 240, 138, 0.6)',
    accentColor: '#F59E0B',
    hillColor: 'rgba(48, 32, 11, 0.75)',
    cssGradient: 'from-[#120C05] via-[#261A09] to-[#3B280D]',
  },
  {
    tier: 7,
    labelAr: 'كسوف القرمزي',
    labelEn: 'Crimson Eclipse',
    topColor: '#12050A',
    midColor: '#280A17',
    bottomColor: '#420F24',
    orbA: 'rgba(244, 63, 94, 0.2)',
    orbB: 'rgba(251, 113, 133, 0.14)',
    gridColor: 'rgba(251, 113, 133, 0.09)',
    starColor: 'rgba(254, 205, 211, 0.55)',
    accentColor: '#F43F5E',
    hillColor: 'rgba(54, 12, 29, 0.76)',
    cssGradient: 'from-[#12050A] via-[#280A17] to-[#420F24]',
  },
  {
    tier: 8,
    labelAr: 'الفراغ الملكي',
    labelEn: 'Royal Void',
    topColor: '#070414',
    midColor: '#140A30',
    bottomColor: '#22114F',
    orbA: 'rgba(99, 102, 241, 0.22)',
    orbB: 'rgba(250, 204, 21, 0.14)',
    gridColor: 'rgba(129, 140, 248, 0.1)',
    starColor: 'rgba(224, 231, 255, 0.62)',
    accentColor: '#818CF8',
    hillColor: 'rgba(22, 12, 52, 0.78)',
    cssGradient: 'from-[#070414] via-[#140A30] to-[#22114F]',
  },
  {
    tier: 9,
    labelAr: 'ذروة الأطياف',
    labelEn: 'Prismatic Zenith',
    topColor: '#050819',
    midColor: '#181038',
    bottomColor: '#0C2D3D',
    orbA: 'rgba(236, 72, 153, 0.18)',
    orbB: 'rgba(45, 212, 191, 0.18)',
    gridColor: 'rgba(250, 204, 21, 0.11)',
    starColor: 'rgba(255, 255, 255, 0.72)',
    accentColor: '#FACC15',
    hillColor: 'rgba(16, 28, 56, 0.76)',
    cssGradient: 'from-[#050819] via-[#181038] to-[#0C2D3D]',
  },
];

export function getBiomePalette(level: number): BiomePalette {
  const safe = Math.max(1, Math.floor(level || 1));
  const tier = Math.floor((safe - 1) / 15) % BIOME_PALETTES.length;
  return BIOME_PALETTES[tier];
}

// ============================================================
// Combo Fever Helper
// ============================================================
export interface FeverInfo {
  mult: 1 | 2 | 3;
  isFever: boolean;
  label: string;
  color: string;
}

export function getFeverInfo(combo: number): FeverInfo {
  if (combo >= 6) {
    return {
      mult: 3,
      isFever: true,
      label: '🔥 FEVER x3',
      color: '#FACC15',
    };
  }
  if (combo >= 3) {
    return {
      mult: 2,
      isFever: true,
      label: '⚡ COMBO x2',
      color: '#FB923C',
    };
  }
  return {
    mult: 1,
    isFever: false,
    label: '',
    color: '#38BDF8',
  };
}

// ============================================================
// Particle Burst System
// ============================================================
export type JuiceParticleKind = 'circle' | 'star' | 'spark';

export interface JuiceParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  gravity: number;
  kind: JuiceParticleKind;
}

export function spawnBurst(
  list: JuiceParticle[],
  x: number,
  y: number,
  color: string,
  count = 10,
  speed = 190,
  kind: JuiceParticleKind = 'circle',
  gravity = 320
): void {
  const maxParticles = 140;
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.55;
    const spd = speed * (0.45 + Math.random() * 0.75);
    const maxLife = 0.28 + Math.random() * 0.34;
    list.push({
      x,
      y,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd - (gravity > 0 ? 45 : 0),
      size: 2.8 + Math.random() * 4.2,
      life: maxLife,
      maxLife,
      color: i % 4 === 0 ? '#FFFFFF' : color,
      gravity,
      kind,
    });
  }
  if (list.length > maxParticles) {
    list.splice(0, list.length - maxParticles);
  }
}

export function updateParticles(list: JuiceParticle[], dt: number): void {
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i];
    p.life -= dt;
    if (p.life <= 0) {
      list.splice(i, 1);
      continue;
    }
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
}

export function drawParticles(ctx: CanvasRenderingContext2D, list: JuiceParticle[]): void {
  if (list.length === 0) return;
  ctx.save();
  for (const p of list) {
    const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    const sz = p.size * (0.45 + alpha * 0.55);

    if (p.kind === 'star') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(alpha * 5);
      ctx.beginPath();
      ctx.moveTo(0, -sz * 1.3);
      ctx.lineTo(sz * 0.42, -sz * 0.42);
      ctx.lineTo(sz * 1.3, 0);
      ctx.lineTo(sz * 0.42, sz * 0.42);
      ctx.lineTo(0, sz * 1.3);
      ctx.lineTo(-sz * 0.42, sz * 0.42);
      ctx.lineTo(-sz * 1.3, 0);
      ctx.lineTo(-sz * 0.42, -sz * 0.42);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (p.kind === 'spark') {
      ctx.fillRect(p.x - sz * 0.5, p.y - sz * 0.5, sz * 1.5, sz * 0.65);
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, sz * 0.62, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

// ============================================================
// Micro Screen-Shake
// ============================================================
export interface ShakeState {
  intensity: number;
  decay: number;
}

export function createShakeState(): ShakeState {
  return {intensity: 0, decay: 36};
}

export function triggerShake(state: ShakeState, intensity: number): void {
  state.intensity = Math.min(18, Math.max(state.intensity, intensity));
}

export function updateShake(
  state: ShakeState,
  dt: number
): {ox: number; oy: number} {
  if (state.intensity <= 0.15) {
    state.intensity = 0;
    return {ox: 0, oy: 0};
  }
  const ox = (Math.random() - 0.5) * state.intensity * 2;
  const oy = (Math.random() - 0.5) * state.intensity * 2;
  state.intensity = Math.max(0, state.intensity - state.decay * dt);
  return {ox, oy};
}

// ============================================================
// Parallax / Dynamic Biome Background
// ============================================================
export function drawDynamicBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  palette: BiomePalette,
  elapsed: number,
  scroll = 0,
  direction: 'horizontal' | 'vertical' = 'horizontal'
): void {
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, palette.topColor);
  grad.addColorStop(0.55, palette.midColor);
  grad.addColorStop(1, palette.bottomColor);
  ctx.fillStyle = grad;
  ctx.fillRect(-20, -20, w + 40, h + 40);

  // Soft drifting nebula orbs
  const orb1X = w * 0.25 + Math.sin(elapsed * 0.4) * 38;
  const orb1Y = h * 0.28 + Math.cos(elapsed * 0.3) * 20;
  const g1 = ctx.createRadialGradient(orb1X, orb1Y, 8, orb1X, orb1Y, Math.max(w, h) * 0.36);
  g1.addColorStop(0, palette.orbA);
  g1.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, w, h);

  const orb2X = w * 0.78 + Math.cos(elapsed * 0.35) * 34;
  const orb2Y = h * 0.68 + Math.sin(elapsed * 0.45) * 18;
  const g2 = ctx.createRadialGradient(orb2X, orb2Y, 8, orb2X, orb2Y, Math.max(w, h) * 0.34);
  g2.addColorStop(0, palette.orbB);
  g2.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, w, h);

  // Subtle parallax twinkling stars
  ctx.fillStyle = palette.starColor;
  for (let i = 0; i < 32; i++) {
    const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(elapsed * (1.2 + (i % 5) * 0.4) + i * 2.1));
    ctx.globalAlpha = twinkle * 0.85;
    let sx = 0;
    let sy = 0;
    if (direction === 'horizontal') {
      sx = (((i * 113) - scroll * (0.12 + (i % 3) * 0.08)) % w + w) % w;
      sy = (i * 59) % Math.floor(h * 0.78);
    } else {
      sx = (i * 97 + palette.tier * 23) % w;
      sy = (((i * 67) + scroll * (0.28 + (i % 3) * 0.2)) % h + h) % h;
    }
    const r = i % 5 === 0 ? 2.2 : 1.3;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Subtle parallax hills for horizontal games
  if (direction === 'horizontal') {
    ctx.fillStyle = palette.hillColor;
    ctx.beginPath();
    ctx.moveTo(-10, h + 10);
    const step = 48;
    for (let x = -10; x <= w + step; x += step) {
      const worldX = x + scroll * 0.22;
      const hillY = h * 0.78 + Math.sin(worldX * 0.0085) * 24 + Math.cos(worldX * 0.019) * 10;
      ctx.lineTo(x, hillY);
    }
    ctx.lineTo(w + step, h + 10);
    ctx.closePath();
    ctx.fill();
  }
}

// ============================================================
// Expressive Animated Character Renderer
// ============================================================
export type HeroMood = 'idle' | 'happy' | 'jump' | 'fall' | 'shock' | 'fever' | 'win' | 'dead';

export interface DrawHeroOptions {
  skin: HeroSkin;
  mood: HeroMood;
  elapsed: number;
  scaleX?: number;
  scaleY?: number;
  lookX?: number; // -1..1
  lookY?: number; // -1..1
  fever?: boolean;
  shape?: 'rounded' | 'orb';
}

function drawRoundedPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function drawExpressiveHero(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  opts: DrawHeroOptions
): void {
  const {
    skin,
    mood,
    elapsed,
    scaleX = 1,
    scaleY = 1,
    lookX = 0,
    lookY = 0,
    fever = false,
    shape = 'rounded',
  } = opts;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scaleX, scaleY);

  // Fever pulsing aura
  if (fever || mood === 'fever' || mood === 'win') {
    const pulse = 1 + Math.sin(elapsed * 14) * 0.14;
    ctx.fillStyle = fever ? 'rgba(250, 204, 21, 0.3)' : skin.glow;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.85 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = fever ? '#FACC15' : skin.secondary;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.72 * pulse, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = skin.glow;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.68, 0, Math.PI * 2);
    ctx.fill();
  }

  // Body gradient
  const half = size / 2;
  const bodyGrad = ctx.createLinearGradient(-half, -half, half, half);
  bodyGrad.addColorStop(0, skin.accent);
  bodyGrad.addColorStop(0.28, skin.primary);
  bodyGrad.addColorStop(1, skin.secondary);
  ctx.fillStyle = bodyGrad;

  if (shape === 'orb') {
    ctx.beginPath();
    ctx.arc(0, 0, half, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  } else {
    drawRoundedPath(ctx, -half, -half, size, size, size * 0.28);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.42)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  // Top gloss shine
  ctx.fillStyle = 'rgba(255,255,255,0.32)';
  ctx.beginPath();
  ctx.ellipse(-size * 0.14, -size * 0.26, size * 0.18, size * 0.08, -0.3, 0, Math.PI * 2);
  ctx.fill();

  // Accessories per unlockable skin
  if (skin.accessory === 'crown') {
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-half * 0.56, -half + 2);
    ctx.lineTo(-half * 0.64, -half - size * 0.26);
    ctx.lineTo(-half * 0.24, -half - size * 0.1);
    ctx.lineTo(0, -half - size * 0.34);
    ctx.lineTo(half * 0.24, -half - size * 0.1);
    ctx.lineTo(half * 0.64, -half - size * 0.26);
    ctx.lineTo(half * 0.56, -half + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (skin.accessory === 'headband') {
    ctx.fillStyle = '#064E3B';
    ctx.fillRect(-half - 1, -half * 0.42, size + 2, size * 0.16);
    ctx.fillStyle = '#34D399';
    ctx.fillRect(-half * 0.22, -half * 0.4, half * 0.44, size * 0.12);
    // fluttering tail
    const wave = Math.sin(elapsed * 12) * 4;
    ctx.strokeStyle = '#10B981';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-half, -half * 0.34);
    ctx.quadraticCurveTo(-half - 8, -half * 0.34 + wave, -half - 14, -half * 0.15 + wave);
    ctx.stroke();
  } else if (skin.accessory === 'flame') {
    const fH = size * (0.28 + Math.sin(elapsed * 18) * 0.08);
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.moveTo(-half * 0.42, -half + 2);
    ctx.quadraticCurveTo(-half * 0.25, -half - fH * 0.9, 0, -half - fH);
    ctx.quadraticCurveTo(half * 0.25, -half - fH * 0.9, half * 0.42, -half + 2);
    ctx.closePath();
    ctx.fill();
  } else if (skin.accessory === 'halo') {
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, -half - 7 + Math.sin(elapsed * 6) * 2, half * 0.58, 4.2, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Face features
  const eyeOffsetX = size * 0.19;
  const eyeBaseY = -size * 0.06;
  const pupilShiftX = lookX * size * 0.06;
  const pupilShiftY = lookY * size * 0.05;
  const blink = mood !== 'dead' && mood !== 'shock' && Math.sin(elapsed * 2.7) > 0.965;

  if (skin.accessory === 'visor') {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    drawRoundedPath(ctx, -half * 0.72, eyeBaseY - size * 0.13, size * 0.72, size * 0.24, 5);
    ctx.fill();
    ctx.strokeStyle = '#67E8F9';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  if (mood === 'dead') {
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.2;
    for (const dir of [-1, 1]) {
      const ex = dir * eyeOffsetX;
      ctx.beginPath();
      ctx.moveTo(ex - 4, eyeBaseY - 4);
      ctx.lineTo(ex + 4, eyeBaseY + 4);
      ctx.moveTo(ex + 4, eyeBaseY - 4);
      ctx.lineTo(ex - 4, eyeBaseY + 4);
      ctx.stroke();
    }
  } else if (blink) {
    ctx.strokeStyle = skin.eyeColor;
    ctx.lineWidth = 2.2;
    for (const dir of [-1, 1]) {
      const ex = dir * eyeOffsetX;
      ctx.beginPath();
      ctx.moveTo(ex - 4, eyeBaseY);
      ctx.lineTo(ex + 4, eyeBaseY);
      ctx.stroke();
    }
  } else {
    const eyeR = mood === 'shock' ? size * 0.135 : size * 0.11;
    for (const dir of [-1, 1]) {
      const ex = dir * eyeOffsetX;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex, eyeBaseY, eyeR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = fever ? '#DC2626' : skin.eyeColor;
      ctx.beginPath();
      ctx.arc(
        ex + pupilShiftX,
        eyeBaseY + pupilShiftY,
        mood === 'shock' ? eyeR * 0.42 : eyeR * 0.56,
        0,
        Math.PI * 2
      );
      ctx.fill();

      // specular glint
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex + pupilShiftX - 1.2, eyeBaseY + pupilShiftY - 1.3, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Cute cheeks on happy/win/fever
  if (mood === 'happy' || mood === 'win' || fever) {
    ctx.fillStyle = 'rgba(244, 114, 182, 0.45)';
    ctx.beginPath();
    ctx.ellipse(-size * 0.28, size * 0.11, size * 0.08, size * 0.045, 0, 0, Math.PI * 2);
    ctx.ellipse(size * 0.28, size * 0.11, size * 0.08, size * 0.045, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Expressive mouth
  const my = size * 0.18;
  ctx.strokeStyle = skin.eyeColor;
  ctx.fillStyle = skin.eyeColor;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  if (mood === 'shock' || mood === 'fall') {
    ctx.beginPath();
    ctx.ellipse(0, my + 1, size * 0.09, size * 0.11, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (mood === 'win' || mood === 'happy' || mood === 'jump' || fever) {
    ctx.beginPath();
    ctx.arc(0, my - 2, size * 0.12, 0.15, Math.PI - 0.15);
    ctx.stroke();
  } else if (mood === 'dead') {
    ctx.beginPath();
    ctx.moveTo(-size * 0.12, my + 2);
    ctx.lineTo(size * 0.12, my - 2);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-size * 0.08, my);
    ctx.lineTo(size * 0.08, my);
    ctx.stroke();
  }

  ctx.restore();
}

export function getMoodEmoji(mood: HeroMood, skin: HeroSkin): string {
  switch (mood) {
    case 'win':
      return '🥳';
    case 'fever':
      return '🔥';
    case 'happy':
      return '😄';
    case 'jump':
      return '🤩';
    case 'shock':
    case 'fall':
      return '😱';
    case 'dead':
      return '😵';
    default:
      return skin.emoji;
  }
}
