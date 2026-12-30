export type PlanetTheme = 'cyan' | 'violet' | 'blue' | 'gold' | 'magenta';

export interface MagneticPlanet {
  id: number;
  x: number;
  baseY: number;
  y: number;
  z: number;
  coreRadius: number;
  orbitRadius: number;
  captureRadius: number;
  theme: PlanetTheme;
  moveAmp: number;
  moveSpeed: number;
  movePhase: number;
  magnetStrength: number;
  tiltX: number;
  tiltZ: number;
  spinSpeed: number;
  captured: boolean;
  scored: boolean;
  isGolden: boolean;
}

export interface ShipState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  speed: number;
  heading: number;
  bankAngle: number;
  capturedPlanetId: number | null;
  orbitAngle: number;
  orbitDir: 1 | -1;
  orbitRadiusCurrent: number;
  orbitCharge: number; // 0 to 1 while holding in orbit
  goldenAuraTimer: number; // >0 after Super Slingshot
  alive: boolean;
}

export interface MagneticSaveState {
  bestScore: number;
  bestCombo: number;
  bestPlanets: number;
  gamesPlayed: number;
  muted: boolean;
  musicEnabled: boolean;
}

export const MAGNETIC_STORAGE_KEY = 'juzoor_magnetic_sling_v1';

export const DEFAULT_MAGNETIC_SAVE: MagneticSaveState = {
  bestScore: 0,
  bestCombo: 0,
  bestPlanets: 0,
  gamesPlayed: 0,
  muted: false,
  musicEnabled: true,
};

export function loadMagneticSave(): MagneticSaveState {
  try {
    const raw = window.localStorage.getItem(MAGNETIC_STORAGE_KEY);
    if (!raw) return DEFAULT_MAGNETIC_SAVE;
    const parsed = JSON.parse(raw) as Partial<MagneticSaveState>;
    return {
      bestScore:
        typeof parsed.bestScore === 'number' && parsed.bestScore >= 0
          ? Math.floor(parsed.bestScore)
          : 0,
      bestCombo:
        typeof parsed.bestCombo === 'number' && parsed.bestCombo >= 0
          ? Math.floor(parsed.bestCombo)
          : 0,
      bestPlanets:
        typeof parsed.bestPlanets === 'number' && parsed.bestPlanets >= 0
          ? Math.floor(parsed.bestPlanets)
          : 0,
      gamesPlayed:
        typeof parsed.gamesPlayed === 'number' && parsed.gamesPlayed >= 0
          ? Math.floor(parsed.gamesPlayed)
          : 0,
      muted: Boolean(parsed.muted),
      musicEnabled: parsed.musicEnabled === undefined ? true : Boolean(parsed.musicEnabled),
    };
  } catch {
    return DEFAULT_MAGNETIC_SAVE;
  }
}

export function saveMagneticSave(state: MagneticSaveState): void {
  try {
    window.localStorage.setItem(MAGNETIC_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export interface PlanetThemeColors {
  primaryHex: number;
  secondaryHex: number;
  glowCss: string;
}

export const PLANET_THEME_MAP: Record<PlanetTheme, PlanetThemeColors> = {
  cyan: {primaryHex: 0x22d3ee, secondaryHex: 0x0ea5e9, glowCss: '#22d3ee'},
  violet: {primaryHex: 0xa855f7, secondaryHex: 0xe879f9, glowCss: '#a855f7'},
  blue: {primaryHex: 0x3b82f6, secondaryHex: 0x38bdf8, glowCss: '#3b82f6'},
  gold: {primaryHex: 0xfacc15, secondaryHex: 0xf59e0b, glowCss: '#facc15'},
  magenta: {primaryHex: 0xf43f5e, secondaryHex: 0xd946ef, glowCss: '#f43f5e'},
};

const THEMES_CYCLE: PlanetTheme[] = ['cyan', 'blue', 'violet', 'magenta'];

export function generatePlanetAt(index: number, prevPlanet: MagneticPlanet | null): MagneticPlanet {
  const difficulty = Math.min(1, index / 45);
  const isGolden = index > 0 && index % 5 === 0;

  // Deterministic-feeling rich spacing & angle progression
  const prevX = prevPlanet ? prevPlanet.x : 0;
  const prevY = prevPlanet ? prevPlanet.baseY : 0;

  const baseStepX = index === 0 ? 10.2 : 12.2 + difficulty * 4.8 + Math.random() * 2.6;
  const maxStepY = index === 0 ? 1.4 : 4.2 + difficulty * 2.6;
  let nextY =
    index === 0
      ? 0.8
      : prevY + (Math.random() * 2 - 1) * maxStepY;

  // Keep vertical corridor bounded cleanly while still varied
  if (nextY > 9.5) nextY = 9.5 - Math.random() * 2.5;
  if (nextY < -9.5) nextY = -9.5 + Math.random() * 2.5;

  const coreRadius =
    index === 0
      ? 1.38
      : Math.max(1.02, 1.42 - difficulty * 0.28 + (Math.random() * 0.2 - 0.1));

  const orbitRadius =
    index === 0
      ? 2.85
      : Math.max(2.35, 3.05 - difficulty * 0.45 + (Math.random() * 0.35 - 0.15));

  const captureRadius =
    index === 0
      ? 5.0
      : Math.max(3.65, 4.75 - difficulty * 0.85);

  const hasMotion = index >= 5 && (index % 3 === 0 || difficulty > 0.45);
  const moveAmp = hasMotion ? 1.1 + difficulty * 1.9 : 0;
  const moveSpeed = hasMotion ? 1.2 + difficulty * 1.35 : 0;

  const theme: PlanetTheme = isGolden
    ? 'gold'
    : THEMES_CYCLE[index % THEMES_CYCLE.length];

  return {
    id: index,
    x: prevX + baseStepX,
    baseY: nextY,
    y: nextY,
    z: (Math.random() - 0.5) * 0.8,
    coreRadius,
    orbitRadius,
    captureRadius,
    theme,
    moveAmp,
    moveSpeed,
    movePhase: Math.random() * Math.PI * 2,
    magnetStrength: 28 + difficulty * 14,
    tiltX: (Math.random() - 0.5) * 0.55,
    tiltZ: (Math.random() - 0.5) * 0.45,
    spinSpeed: (Math.random() > 0.5 ? 1 : -1) * (0.45 + Math.random() * 0.55),
    captured: false,
    scored: false,
    isGolden,
  };
}
