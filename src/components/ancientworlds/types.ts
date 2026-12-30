export type AncientRegionId = 'egypt' | 'levant' | 'mesopotamia';

export type ExcavationTool = 'pickaxe' | 'brush' | 'scanner';

export type ArtifactModelKind =
  | 'tut_mask'
  | 'ugarit_tablet'
  | 'winged_bull'
  | 'palmyra_vessel'
  | 'hammurabi_stele'
  | 'rosetta_stone'
  | 'scarab_seal'
  | 'alabaster_jar'
  | 'ishtar_lion'
  | 'petra_relief'
  | 'ur_ram'
  | 'byblos_dagger'
  | 'baalbek_eagle'
  | 'hatshepsut_obelisk'
  | 'ur_lyre';

export interface BilingualText {
  ar: string;
  en: string;
}

export interface AncientRegion {
  id: AncientRegionId;
  name: BilingualText;
  subtitle: BilingualText;
  color: string;
  badgeClass: string;
}

export interface ArtifactDefinition {
  id: string;
  stageNumber: number;
  regionId: AncientRegionId;
  modelKind: ArtifactModelKind;
  name: BilingualText;
  era: BilingualText;
  civilization: BilingualText;
  material: BilingualText;
  dimensions: string;
  probableUse: BilingualText;
  scientificFact: BilingualText;
  archaeologicalHypothesis: BilingualText;
  ethicsNote: BilingualText;
  xpValue: number;
}

export interface StagePalette {
  skyTop: string;
  skyHorizon: string;
  fogColor: string;
  groundColor: string;
  stonePrimary: string;
  stoneSecondary: string;
  sunColor: string;
  rockColors: [string, string, string];
  sandColor: string;
}

export interface ExcavationStage {
  stageNumber: number;
  id: string;
  regionId: AncientRegionId;
  title: BilingualText;
  location: BilingualText;
  era: BilingualText;
  gridSize: 4 | 5;
  /** Number of solid rock strata on each cell (1..3) */
  rockLayers: 1 | 2 | 3;
  /** Number of loose sand strata on top or protecting the artifact (1..2) */
  sandLayers: 1 | 2;
  /** Number of fragile/sensitive cells that crack if hit by pickaxe */
  fragileCount: number;
  /** Total time limit in seconds */
  timeLimitSec: number;
  /** Brush strokes needed on exposed artifact cells to polish from 0% to 100% */
  polishStrokesRequired: number;
  /** Difficulty tier label 1..5 */
  difficulty: 1 | 2 | 3 | 4 | 5;
  palette: StagePalette;
  artifact: ArtifactDefinition;
}

export interface StageCellState {
  /** Remaining hard rock strata */
  rock: number;
  /** Remaining sand/dust strata */
  sand: number;
  /** Whether this cell sits directly above/holding the artifact */
  hasArtifact: boolean;
  /** Whether this cell contains a sensitive/fragile trap (must use brush, not pickaxe!) */
  isFragile: boolean;
  /** Whether fragile danger has been neutralized safely with brush */
  fragileCleared: boolean;
  /** Whether scanner currently highlights this cell */
  scanned: boolean;
  /** How much gold-polishing (0..1) has been done on this artifact cell */
  polish: number;
}

export interface StageProgressRecord {
  completed: boolean;
  bestCleanPercent: number;
  bestTimeLeftSec: number;
  bestIntegrity: number;
  stars: 1 | 2 | 3;
  discoveredAt?: number;
}

export interface AncientWorldsSave {
  version: 2;
  xp: number;
  soundMuted: boolean;
  unlockedStage: number; // 1..15
  lastPlayedStage: number; // 1..15
  stages: Record<number, StageProgressRecord>;
}

export type GameScreen = 'hub' | 'dig' | 'museum';
