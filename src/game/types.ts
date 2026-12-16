export type GameStatus = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export type WeatherKind = 'sunny' | 'cloudy' | 'rainy' | 'snowy';

export type WorldId = 'forest' | 'desert' | 'snow' | 'night';

export type CharacterId =
  | 'fox_classic'
  | 'fox_golden'
  | 'fox_arctic'
  | 'bunny_clover'
  | 'corgi_biscuit'
  | 'cat_midnight'
  | 'golden_fox'
  | 'blue_ninja'
  | 'mini_robot'
  | 'panda'
  | 'baby_dragon'
  | 'astronaut'
  | 'ice_wizard'
  | 'fire_phoenix';

export type PowerUpKind = 'magnet' | 'shield' | 'double_coins' | 'speed_boost';

export type ObstacleKind = 'stump' | 'bramble' | 'totem' | 'swooper';

export type MenuTab = 'none' | 'shop' | 'worlds' | 'missions' | 'achievements' | 'profile';

export interface CharacterDef {
  id: CharacterId;
  name: string;
  species:
    | 'fox'
    | 'bunny'
    | 'corgi'
    | 'cat'
    | 'golden_fox'
    | 'ninja'
    | 'robot'
    | 'panda'
    | 'dragon'
    | 'astronaut'
    | 'wizard'
    | 'phoenix';
  description: string;
  price: number;
  unlockAfterDays?: number;
  furPrimary: string;
  furSecondary: string;
  furCream: string;
  pawColor: string;
  scarfPrimary: string;
  scarfSecondary: string;
  earInner: string;
}

export interface WorldDef {
  id: WorldId;
  name: string;
  subtitle: string;
  price: number;
  unlockHint: string;
  previewSky: string;
  previewGround: string;
  accentColor: string;
}

export interface PowerUpDef {
  kind: PowerUpKind;
  name: string;
  description: string;
  duration: number;
  price: number;
  color: string;
  bgColor: string;
}

export type MissionMetric =
  | 'coins'
  | 'run_coins'
  | 'survive_seconds'
  | 'avoid_obstacles'
  | 'double_jumps'
  | 'collect_powerups'
  | 'run_score'
  | 'distance'
  | 'games_played';

export type MissionDifficulty = 'easy' | 'medium' | 'hard';

export interface MissionItemReward {
  kind: PowerUpKind;
  qty: number;
  label: string;
}

export interface DayMissionDef {
  day: number;
  id: string;
  title: string;
  description: string;
  difficulty: MissionDifficulty;
  metric: MissionMetric;
  target: number;
  rewardCoins: number;
  rewardXp: number;
  rewardItem?: MissionItemReward;
}

export interface DayMissionState {
  day: number;
  id: string;
  progress: number;
  completed: boolean;
  claimed: boolean;
}

export interface DailyMissionState {
  id: string;
  title: string;
  metric: MissionMetric;
  target: number;
  progress: number;
  reward: number;
  completed: boolean;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  reward: number;
}

export interface SaveData {
  version: number;
  firstLaunchTimestamp: number;
  playerName: string;
  pointsBalance: number;
  lifetimePoints: number;
  xp: number;
  highScore: number;
  bestCoins: number;
  totalCoins: number;
  gamesPlayed: number;
  totalObstaclesAvoided: number;
  totalPowerUpsUsed: number;
  completedMissionsTotal: number;
  selectedCharacter: CharacterId;
  unlockedCharacters: CharacterId[];
  selectedWorld: WorldId;
  unlockedWorlds: WorldId[];
  visitedWorlds: WorldId[];
  powerUpInventory: Record<PowerUpKind, number>;
  unlockedAchievements: string[];
  dailyMissionsDate: string;
  dailyMissions: DailyMissionState[];
  missionCalendar: DayMissionState[];
  claimedMissionDays: number[];
}

export interface PlayerState {
  x: number;
  y: number;
  vy: number;
  width: number;
  height: number;
  jumpsUsed: number;
  maxJumps: number;
  isGrounded: boolean;
  isHoldingJump: boolean;
  isFastFalling: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  squashX: number;
  squashY: number;
  spinAngle: number;
  isSpinning: boolean;
  runPhase: number;
  scarfPhase: number;
  blinkTimer: number;
  isBlinking: boolean;
  hurtTimer: number;
  invulnerableTimer: number;
}

export interface Obstacle {
  id: number;
  kind: ObstacleKind;
  x: number;
  y: number;
  width: number;
  height: number;
  baseY: number;
  bobPhase: number;
  passed: boolean;
  smashed?: boolean;
}

export interface Coin {
  id: number;
  x: number;
  y: number;
  radius: number;
  baseY: number;
  phase: number;
  collected: boolean;
  value: number;
}

export interface PowerUpOrb {
  id: number;
  kind: PowerUpKind;
  x: number;
  y: number;
  baseY: number;
  radius: number;
  phase: number;
  collected: boolean;
}

export type ParticleShape = 'circle' | 'star' | 'ring' | 'leaf';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  endSize: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
  shape: ParticleShape;
  rotation: number;
  vRot: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface Cloud {
  x: number;
  y: number;
  scale: number;
  speedFactor: number;
  opacity: number;
}

export interface SkyIsland {
  x: number;
  y: number;
  width: number;
  scale: number;
  bobPhase: number;
  hasWaterfall: boolean;
}

export interface Flower {
  x: number;
  yOffset: number;
  petalColor: string;
  size: number;
  swayPhase: number;
}

export interface Butterfly {
  x: number;
  y: number;
  vx: number;
  phase: number;
  color: string;
}

export interface RainDrop {
  x: number;
  y: number;
  len: number;
  speed: number;
  alpha: number;
}

export interface SnowFlake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  alpha: number;
}

export interface StarSpec {
  xFrac: number;
  yFrac: number;
  radius: number;
  twinklePhase: number;
}

export interface ActivePowerUpTimers {
  magnet: number;
  shield: number;
  double_coins: number;
  speed_boost: number;
}

export interface RunSummary {
  score: number;
  distance: number;
  coins: number;
  coinPoints: number;
  obstaclesAvoided: number;
  powerUpsCollected: number;
  doubleJumps: number;
  elapsedSeconds: number;
  isNewBest: boolean;
  pointsEarned: number;
}

export interface GameHUDState {
  status: GameStatus;
  score: number;
  distance: number;
  coins: number;
  coinPoints: number;
  highScore: number;
  bestCoins: number;
  isNewBest: boolean;
  speedMultiplier: number;
  weather: WeatherKind;
  world: WorldId;
  character: CharacterId;
  activePowerUps: ActivePowerUpTimers;
  runTimeSeconds: number;
}
