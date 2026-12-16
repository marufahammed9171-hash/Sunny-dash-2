import { COIN_BASE_POINTS, getPowerUpDef } from './catalog';
import { renderGame } from './renderer';
import { SoundEngine } from './sound';
import {
  ActivePowerUpTimers,
  Butterfly,
  CharacterId,
  Cloud,
  Coin,
  FloatingText,
  Flower,
  GameHUDState,
  GameStatus,
  Obstacle,
  ObstacleKind,
  Particle,
  PlayerState,
  PowerUpKind,
  PowerUpOrb,
  RainDrop,
  RunSummary,
  SkyIsland,
  SnowFlake,
  StarSpec,
  WeatherKind,
  WorldId,
} from './types';

const GRAVITY = 2160;
const FAST_FALL_GRAVITY = 4900;
const JUMP_VELOCITY = -775;
const DOUBLE_JUMP_VELOCITY = -705;
const BASE_SPEED = 260; // Slow, beginner-friendly start
const MAX_SPEED = 620;
const COYOTE_TIME = 0.09;
const JUMP_BUFFER_TIME = 0.12;

const ALL_WEATHERS: WeatherKind[] = ['sunny', 'cloudy', 'rainy', 'snowy'];
const ALL_POWERUPS: PowerUpKind[] = ['magnet', 'shield', 'double_coins', 'speed_boost'];

const WEATHER_LABELS: Record<WeatherKind, string> = {
  sunny: 'Sunny Skies',
  cloudy: 'Cloudy Breeze',
  rainy: 'Rain Shower',
  snowy: 'Snowfall',
};

export interface EngineCallbacks {
  onHUDChange: (hud: GameHUDState) => void;
  onLiveStats?: (stats: {
    coins: number;
    obstaclesAvoided: number;
    doubleJumps: number;
    powerUpsCollected: number;
    elapsedSeconds: number;
    score: number;
    distance: number;
  }) => void;
  onRunComplete?: (summary: RunSummary) => void;
}

export class RunnerEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private sound: SoundEngine;
  private callbacks: EngineCallbacks;

  private rafId: number | null = null;
  private lastTimestamp: number = 0;

  private dpr: number = 1;
  private scale: number = 1;
  private worldW: number = 960;
  private worldH: number = 500;
  private groundY: number = 422;

  private status: GameStatus = 'TITLE_MENU';
  private time: number = 0;
  private runTimeSeconds: number = 0;
  private scrollX: number = 0;
  private distance: number = 0;
  private speed: number = BASE_SPEED;
  private coinScore: number = 0;
  private coinsCollected: number = 0;
  private obstaclesAvoided: number = 0;
  private doubleJumpsCount: number = 0;
  private powerUpsCollectedCount: number = 0;

  private coinCombo: number = 0;
  private coinComboTimer: number = 0;
  private highScore: number = 0;
  private bestCoins: number = 0;
  private prevHighScore: number = 0;
  private isNewBest: boolean = false;
  private announcedNewBest: boolean = false;
  private nextMilestone: number = 250;
  private gameOverAt: number = 0;

  private worldId: WorldId = 'forest';
  private characterId: CharacterId = 'fox_classic';

  private activePowerUps: ActivePowerUpTimers = {
    magnet: 0,
    shield: 0,
    double_coins: 0,
    speed_boost: 0,
  };
  private powerUpSpawnTimer: number = 15;

  private shakeTimer: number = 0;
  private shakeIntensity: number = 0;

  private entityIdSeq: number = 1;
  private nextSpawnGap: number = 340;
  private spawnAccum: number = 0;
  private wavesSinceCoins: number = 0;

  // Dynamic Weather System (changes every 30-60 seconds)
  private activeWeather: WeatherKind = 'sunny';
  private weatherQueue: WeatherKind[] = [];
  private weatherTimer: number = 40;
  private weatherWeights: Record<WeatherKind, number> = {
    sunny: 1,
    cloudy: 0,
    rainy: 0,
    snowy: 0,
  };
  private lightningTimer: number = 12;
  private lightningAlpha: number = 0;
  private rainDrops: RainDrop[] = [];
  private snowFlakes: SnowFlake[] = [];
  private stars: StarSpec[] = [];

  private player: PlayerState;
  private obstacles: Obstacle[] = [];
  private coins: Coin[] = [];
  private powerUpOrbs: PowerUpOrb[] = [];
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private clouds: Cloud[] = [];
  private islands: SkyIsland[] = [];
  private flowers: Flower[] = [];
  private butterflies: Butterfly[] = [];

  private hudSyncCounter: number = 0;
  private liveStatsAccum: number = 0;
  private needsDraw: boolean = true;

  constructor(
    canvas: HTMLCanvasElement,
    sound: SoundEngine,
    callbacks: EngineCallbacks,
    initialProfile: {
      highScore: number;
      bestCoins: number;
      worldId: WorldId;
      characterId: CharacterId;
    }
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d', { alpha: false }) || canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.sound = sound;
    this.callbacks = callbacks;

    this.highScore = initialProfile.highScore;
    this.bestCoins = initialProfile.bestCoins;
    this.prevHighScore = initialProfile.highScore;
    this.worldId = initialProfile.worldId;
    this.characterId = initialProfile.characterId;

    this.player = this.createInitialPlayer();
    this.initScenery();
    this.initWeatherParticles();
  }

  public syncProfileSelection(profile: {
    highScore: number;
    bestCoins: number;
    worldId: WorldId;
    characterId: CharacterId;
  }): void {
    this.highScore = profile.highScore;
    this.bestCoins = profile.bestCoins;
    this.worldId = profile.worldId;
    this.characterId = profile.characterId;
    this.needsDraw = true;
    this.emitHUD();
  }

  private createInitialPlayer(): PlayerState {
    return {
      x: 150,
      y: this.groundY,
      vy: 0,
      width: 44,
      height: 54,
      jumpsUsed: 0,
      maxJumps: 2,
      isGrounded: true,
      isHoldingJump: false,
      isFastFalling: false,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      squashX: 1,
      squashY: 1,
      spinAngle: 0,
      isSpinning: false,
      runPhase: 0,
      scarfPhase: 0,
      blinkTimer: 2.5,
      isBlinking: false,
      hurtTimer: 0,
      invulnerableTimer: 0,
    };
  }

  private initScenery(): void {
    this.clouds = [
      { x: 110, y: 72, scale: 0.9, speedFactor: 0.08, opacity: 0.88 },
      { x: 340, y: 112, scale: 0.72, speedFactor: 0.06, opacity: 0.78 },
      { x: 610, y: 60, scale: 1.05, speedFactor: 0.1, opacity: 0.9 },
      { x: 860, y: 128, scale: 0.78, speedFactor: 0.07, opacity: 0.82 },
      { x: 1050, y: 86, scale: 0.95, speedFactor: 0.09, opacity: 0.85 },
      { x: 220, y: 92, scale: 0.85, speedFactor: 0.075, opacity: 0.82 },
    ];

    this.islands = [
      { x: 260, y: 165, width: 115, scale: 0.88, bobPhase: 0.4, hasWaterfall: true },
      { x: 740, y: 138, width: 92, scale: 0.74, bobPhase: 2.3, hasWaterfall: false },
    ];

    const petalPalette = ['#FFFFFF', '#FDE047', '#FB7185', '#C084FC', '#38BDF8'];
    this.flowers = [];
    for (let i = 0; i < 18; i++) {
      this.flowers.push({
        x: i * 85 + ((i * 29) % 45),
        yOffset: 10 + ((i * 17) % 14),
        petalColor: petalPalette[i % petalPalette.length],
        size: 5 + (i % 3),
        swayPhase: i * 0.9,
      });
    }

    const butterflyPalette = ['#F472B6', '#FACC15', '#38BDF8', '#A78BFA'];
    this.butterflies = [];
    for (let i = 0; i < 4; i++) {
      this.butterflies.push({
        x: 180 + i * 230,
        y: this.groundY - 75 - (i % 3) * 38,
        vx: 25 + (i % 2) * 14,
        phase: i * 1.7,
        color: butterflyPalette[i % butterflyPalette.length],
      });
    }

    this.stars = [];
    for (let i = 0; i < 45; i++) {
      this.stars.push({
        xFrac: Math.random(),
        yFrac: 0.05 + Math.random() * 0.82,
        radius: 1 + Math.random() * 1.8,
        twinklePhase: Math.random() * Math.PI * 2,
      });
    }
  }

  private initWeatherParticles(): void {
    this.rainDrops = [];
    for (let i = 0; i < 95; i++) {
      this.rainDrops.push({
        x: Math.random() * 1200,
        y: Math.random() * 600,
        len: 14 + Math.random() * 14,
        speed: 620 + Math.random() * 240,
        alpha: 0.35 + Math.random() * 0.4,
      });
    }

    this.snowFlakes = [];
    for (let i = 0; i < 75; i++) {
      this.snowFlakes.push({
        x: Math.random() * 1200,
        y: Math.random() * 600,
        radius: 2 + Math.random() * 3.2,
        speedY: 48 + Math.random() * 52,
        swayAmp: 10 + Math.random() * 16,
        swayFreq: 1.2 + Math.random() * 1.5,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.5 + Math.random() * 0.45,
      });
    }
  }

  private nextWeatherDuration(): number {
    return 32 + Math.random() * 24;
  }

  private pickNextWeather(): WeatherKind {
    if (this.weatherQueue.length === 0) {
      const pool = ALL_WEATHERS.filter((w) => w !== this.activeWeather);
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      this.weatherQueue = pool;
    }
    return this.weatherQueue.shift() || 'sunny';
  }

  public resize(width: number, height: number): void {
    if (width <= 0 || height <= 0) return;

    const area = width * height;
    const maxDpr = area > 900_000 ? 1.5 : 1.75;
    this.dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    this.canvas.width = Math.round(width * this.dpr);
    this.canvas.height = Math.round(height * this.dpr);

    if (width >= height) {
      this.scale = Math.max(0.55, Math.min(2.6, Math.min(height / 450, width / 840)));
    } else {
      this.scale = Math.max(0.45, Math.min(2.0, Math.min(width / 620, height / 520)));
    }

    this.worldW = width / this.scale;
    this.worldH = height / this.scale;

    const bottomMargin = height < 460 ? 64 : 76;
    const prevGroundY = this.groundY;
    this.groundY = Math.max(250, this.worldH - bottomMargin);

    this.player.x = Math.min(176, Math.max(88, this.worldW * 0.16));
    if (this.player.isGrounded) {
      this.player.y = this.groundY;
    } else {
      this.player.y += this.groundY - prevGroundY;
    }

    for (const b of this.butterflies) {
      b.y = Math.min(b.y, this.groundY - 40);
    }
    this.needsDraw = true;
  }

  public startLoop(): void {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    this.needsDraw = true;
    this.emitHUD();

    const loop = (now: number) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      if (this.status !== 'PAUSED' || this.needsDraw) {
        this.update(dt);
        this.draw();
        this.needsDraw = false;
      }
      this.rafId = requestAnimationFrame(loop);
    };

    this.rafId = requestAnimationFrame(loop);
  }

  public stopLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public getStatus(): GameStatus {
    return this.status;
  }

  public returnToTitle(): void {
    this.status = 'TITLE_MENU';
    this.sound.setMusicState({ paused: false, ducked: false });
    this.obstacles = [];
    this.coins = [];
    this.powerUpOrbs = [];
    this.particles = [];
    this.floatingTexts = [];
    this.activePowerUps = { magnet: 0, shield: 0, double_coins: 0, speed_boost: 0 };
    this.player = this.createInitialPlayer();
    this.player.x = Math.min(176, Math.max(88, this.worldW * 0.16));
    this.player.y = this.groundY;
    this.emitHUD();
  }

  public startNewRun(): void {
    this.sound.unlock();
    this.sound.setMusicState({ paused: false, ducked: false });
    this.sound.playStart();

    this.status = 'PLAYING';
    this.runTimeSeconds = 0;
    this.distance = 0;
    this.speed = BASE_SPEED;
    this.coinScore = 0;
    this.coinsCollected = 0;
    this.obstaclesAvoided = 0;
    this.doubleJumpsCount = 0;
    this.powerUpsCollectedCount = 0;
    this.coinCombo = 0;
    this.coinComboTimer = 0;
    this.prevHighScore = this.highScore;
    this.isNewBest = false;
    this.announcedNewBest = false;
    this.nextMilestone = 250;
    this.shakeTimer = 0;
    this.shakeIntensity = 0;
    this.liveStatsAccum = 0;

    this.activePowerUps = { magnet: 0, shield: 0, double_coins: 0, speed_boost: 0 };
    this.powerUpSpawnTimer = 14 + Math.random() * 8;

    this.activeWeather = 'sunny';
    this.weatherQueue = [];
    this.weatherTimer = this.nextWeatherDuration();
    this.weatherWeights = { sunny: 1, cloudy: 0, rainy: 0, snowy: 0 };
    this.lightningAlpha = 0;

    this.obstacles = [];
    this.coins = [];
    this.powerUpOrbs = [];
    this.particles = [];
    this.floatingTexts = [];
    this.spawnAccum = 0;
    this.nextSpawnGap = 280;
    this.wavesSinceCoins = 0;

    this.player = this.createInitialPlayer();
    this.player.x = Math.min(176, Math.max(88, this.worldW * 0.16));
    this.player.y = this.groundY;
    this.spawnDustBurst(this.player.x, this.groundY, 8);

    this.emitHUD();
  }

  public activatePowerUp(kind: PowerUpKind, fromOrb = false): void {
    if (this.status !== 'PLAYING') return;
    const def = getPowerUpDef(kind);
    this.activePowerUps[kind] = Math.max(this.activePowerUps[kind], def.duration);
    this.powerUpsCollectedCount += 1;

    this.sound.playPowerUp();
    this.spawnPowerUpBurst(this.player.x, this.player.y - 28, def.color);
    this.floatingTexts.push({
      x: this.player.x + 25,
      y: this.player.y - 82,
      vy: -48,
      text: `${def.name}!`,
      color: def.color,
      life: 1.1,
      maxLife: 1.1,
      scale: 1.1,
    });

    if (!fromOrb) {
      this.emitLiveStats();
    }
    this.emitHUD();
  }

  public pause(): void {
    if (this.status === 'PLAYING') {
      this.status = 'PAUSED';
      this.needsDraw = true;
      this.sound.setMusicState({ paused: true });
      this.sound.playTick();
      this.emitHUD();
    }
  }

  public togglePause(): void {
    if (this.status === 'PLAYING') {
      this.pause();
    } else if (this.status === 'PAUSED') {
      this.sound.unlock();
      this.status = 'PLAYING';
      this.lastTimestamp = performance.now();
      this.needsDraw = true;
      this.sound.setMusicState({ paused: false, ducked: false });
      this.sound.playTick();
      this.emitHUD();
    }
  }

  public pressJump(): void {
    this.sound.unlock();

    if (this.status !== 'PLAYING') return;

    this.player.isHoldingJump = true;
    this.player.isFastFalling = false;
    this.player.jumpBufferTimer = JUMP_BUFFER_TIME;
    this.tryExecuteJump();
  }

  public releaseJump(): void {
    this.player.isHoldingJump = false;
    if (this.status === 'PLAYING' && this.player.vy < -240) {
      this.player.vy *= 0.56;
    }
  }

  public setFastFall(active: boolean): void {
    if (this.status !== 'PLAYING') return;
    this.player.isFastFalling = active;
    if (active && !this.player.isGrounded && this.player.vy < 260) {
      this.player.vy = Math.max(this.player.vy, 260);
    }
  }

  private tryExecuteJump(): void {
    if (this.player.jumpBufferTimer <= 0) return;

    if (this.player.isGrounded || (this.player.coyoteTimer > 0 && this.player.jumpsUsed === 0)) {
      this.player.vy = JUMP_VELOCITY;
      this.player.isGrounded = false;
      this.player.coyoteTimer = 0;
      this.player.jumpBufferTimer = 0;
      this.player.jumpsUsed = 1;
      this.player.squashX = 0.78;
      this.player.squashY = 1.24;
      this.player.isSpinning = false;
      this.player.spinAngle = 0;

      this.spawnDustBurst(this.player.x, this.groundY, 7);
      this.sound.playJump();
      return;
    }

    if (this.player.jumpsUsed < this.player.maxJumps) {
      this.player.vy = DOUBLE_JUMP_VELOCITY;
      this.player.jumpsUsed += 1;
      this.player.jumpBufferTimer = 0;
      this.player.squashX = 0.84;
      this.player.squashY = 1.18;
      this.player.isSpinning = true;
      this.player.spinAngle = 0;
      this.doubleJumpsCount += 1;

      this.spawnDoubleJumpFX(this.player.x, this.player.y - 10);
      this.sound.playDoubleJump();
    }
  }

  private currentScore(): number {
    return Math.floor(this.distance * 0.14) + this.coinScore;
  }

  private update(dt: number): void {
    this.time += dt;

    if (this.status === 'PAUSED') {
      return;
    }

    if (this.status === 'TITLE_MENU') {
      const idleSpeed = 110;
      this.scrollX += idleSpeed * dt;
      this.player.runPhase += dt * 9;
      this.player.scarfPhase += dt * 10.5;
      this.updateBlink(dt);
      this.updateScenery(idleSpeed, dt);
      return;
    }

    if (this.status === 'GAME_OVER') {
      if (this.shakeTimer > 0) {
        this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      }
      if (this.player.hurtTimer > 0) {
        this.player.hurtTimer = Math.max(0, this.player.hurtTimer - dt);
      }
      this.updateWeather(dt, false);
      this.updateParticles(dt);
      this.updateFloatingTexts(dt);
      return;
    }

    // --- PLAYING STATE ---
    this.runTimeSeconds += dt;

    // Gentle, beginner-friendly speed ramp with no sudden spikes
    const targetSpeed = Math.min(MAX_SPEED, BASE_SPEED + this.distance * 0.028);
    this.speed += (targetSpeed - this.speed) * Math.min(1, dt * 1.8);

    // Tick active power-up timers
    for (const kind of ALL_POWERUPS) {
      if (this.activePowerUps[kind] > 0) {
        this.activePowerUps[kind] = Math.max(0, this.activePowerUps[kind] - dt);
      }
    }

    const boostMult = this.activePowerUps.speed_boost > 0 ? 1.46 : 1;
    const effectiveSpeed = this.speed * boostMult;
    const dx = effectiveSpeed * dt;

    this.scrollX += dx;
    this.distance += dx * 0.15;

    if (this.coinComboTimer > 0) {
      this.coinComboTimer -= dt;
      if (this.coinComboTimer <= 0) {
        this.coinCombo = 0;
      }
    }

    this.updateWeather(dt, true);
    this.updatePlayer(dt, effectiveSpeed);
    this.updateScenery(effectiveSpeed, dt);

    // Spawn obstacles & coins
    this.spawnAccum += dx;
    if (this.spawnAccum >= this.nextSpawnGap) {
      this.spawnAccum = 0;
      this.spawnWave(effectiveSpeed);
    }

    // Spawn in-world power-up orbs periodically
    this.powerUpSpawnTimer -= dt;
    if (this.powerUpSpawnTimer <= 0) {
      this.powerUpSpawnTimer = 17 + Math.random() * 10;
      this.spawnPowerUpOrb();
    }

    // Update Power-Up Orbs
    for (let i = this.powerUpOrbs.length - 1; i >= 0; i--) {
      const orb = this.powerUpOrbs[i];
      orb.x -= effectiveSpeed * dt;

      if (!orb.collected && this.checkOrbPickup(orb)) {
        orb.collected = true;
        this.activatePowerUp(orb.kind, true);
      }

      if (orb.collected || orb.x < -60) {
        this.powerUpOrbs.splice(i, 1);
      }
    }

    // Update Obstacles & Check Collisions
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      const obsSpeed = obs.kind === 'swooper' ? effectiveSpeed * 1.1 : effectiveSpeed;
      obs.x -= obsSpeed * dt;

      if (obs.kind === 'swooper') {
        obs.y = obs.baseY + Math.sin(this.time * 5.2 + obs.bobPhase) * 9;
      }

      if (!obs.passed && obs.x + obs.width < this.player.x - 16) {
        obs.passed = true;
        this.obstaclesAvoided += 1;
      }

      if (!obs.smashed && this.player.invulnerableTimer <= 0 && this.checkObstacleCollision(obs)) {
        if (this.activePowerUps.speed_boost > 0) {
          // Turbo Boost smashes harmlessly through obstacles
          obs.smashed = true;
          obs.passed = true;
          this.obstaclesAvoided += 1;
          this.spawnPowerUpBurst(obs.x + obs.width * 0.5, obs.y + obs.height * 0.5, '#8B5CF6');
          this.floatingTexts.push({
            x: obs.x + obs.width * 0.5,
            y: obs.y,
            vy: -55,
            text: 'SMASH!',
            color: '#DDD6FE',
            life: 0.7,
            maxLife: 0.7,
            scale: 1.05,
          });
          this.sound.playShieldBreak();
          this.obstacles.splice(i, 1);
          continue;
        }

        if (this.activePowerUps.shield > 0) {
          // Shield absorbs one collision safely
          this.activePowerUps.shield = 0;
          this.player.invulnerableTimer = 1.35;
          obs.smashed = true;
          obs.passed = true;
          this.obstaclesAvoided += 1;
          this.shakeTimer = 0.22;
          this.shakeIntensity = 6;

          this.spawnPowerUpBurst(this.player.x, this.player.y - 26, '#38BDF8');
          this.floatingTexts.push({
            x: this.player.x + 20,
            y: this.player.y - 78,
            vy: -48,
            text: 'SHIELD SAVED!',
            color: '#7DD3FC',
            life: 1.05,
            maxLife: 1.05,
            scale: 1.12,
          });
          this.sound.playShieldBreak();
          this.obstacles.splice(i, 1);
          this.emitHUD();
          continue;
        }

        this.triggerGameOver();
        return;
      }

      if (obs.x + obs.width < -90) {
        this.obstacles.splice(i, 1);
      }
    }

    // Update Coins (with Coin Magnet attraction + strict duplicate-reward guard)
    const magnetActive = this.activePowerUps.magnet > 0;
    const doubleActive = this.activePowerUps.double_coins > 0;
    const targetX = this.player.x;
    const targetY = this.player.y - this.player.height * 0.5;

    for (let i = this.coins.length - 1; i >= 0; i--) {
      const coin = this.coins[i];
      coin.x -= effectiveSpeed * dt;

      if (!coin.collected && magnetActive) {
        const dxM = targetX - coin.x;
        const dyM = targetY - coin.y;
        const distSq = dxM * dxM + dyM * dyM;
        const magnetRange = 230;
        if (distSq < magnetRange * magnetRange && distSq > 1) {
          const dist = Math.sqrt(distSq);
          const pullSpeed = 540 + (1 - dist / magnetRange) * 320;
          coin.x += (dxM / dist) * pullSpeed * dt;
          coin.y += (dyM / dist) * pullSpeed * dt;
        }
      }

      if (!coin.collected && this.checkCoinPickup(coin)) {
        coin.collected = true;
        const pointsAwarded = coin.value * (doubleActive ? 2 : 1);
        this.coinsCollected += 1;
        this.coinScore += pointsAwarded;
        this.coinCombo += 1;
        this.coinComboTimer = 1.4;

        this.sound.playCoin(this.coinCombo);
        this.spawnCoinSparkles(coin.x, coin.y);
        this.floatingTexts.push({
          x: coin.x,
          y: coin.y - 12,
          vy: -58,
          text: doubleActive ? `+${pointsAwarded} (2x)` : `+${pointsAwarded}`,
          color: doubleActive ? '#FDE047' : '#FEF08A',
          life: 0.72,
          maxLife: 0.72,
          scale: doubleActive ? 1.12 : 1,
        });
        this.emitHUD();
      }

      if (coin.collected || coin.x < -60) {
        this.coins.splice(i, 1);
      }
    }

    this.updateParticles(dt);
    this.updateFloatingTexts(dt);

    const score = this.currentScore();
    if (score >= this.nextMilestone) {
      this.sound.playMilestone();
      this.floatingTexts.push({
        x: this.player.x + 40,
        y: this.player.y - 95,
        vy: -42,
        text: `${this.nextMilestone} PTS!`,
        color: '#6EE7B7',
        life: 1.15,
        maxLife: 1.15,
        scale: 1.18,
      });
      this.nextMilestone += 250;
    }

    if (score > this.highScore) {
      this.highScore = score;
      this.isNewBest = true;
      if (!this.announcedNewBest && this.prevHighScore > 0) {
        this.announcedNewBest = true;
        this.sound.playMilestone();
        this.floatingTexts.push({
          x: this.worldW * 0.5,
          y: Math.max(105, this.groundY - 185),
          vy: -32,
          text: 'NEW HIGH SCORE!',
          color: '#FDE047',
          life: 1.4,
          maxLife: 1.4,
          scale: 1.25,
        });
      }
    }

    if (this.coinsCollected > this.bestCoins) {
      this.bestCoins = this.coinsCollected;
    }

    this.liveStatsAccum += dt;
    if (this.liveStatsAccum >= 0.45) {
      this.liveStatsAccum = 0;
      this.emitLiveStats();
    }

    this.hudSyncCounter += 1;
    if (this.hudSyncCounter >= 4) {
      this.hudSyncCounter = 0;
      this.emitHUD();
    }
  }

  private emitLiveStats(): void {
    this.callbacks.onLiveStats?.({
      coins: this.coinsCollected,
      obstaclesAvoided: this.obstaclesAvoided,
      doubleJumps: this.doubleJumpsCount,
      powerUpsCollected: this.powerUpsCollectedCount,
      elapsedSeconds: Math.floor(this.runTimeSeconds),
      score: this.currentScore(),
      distance: Math.floor(this.distance),
    });
  }

  private updateWeather(dt: number, allowTransitions: boolean): void {
    if (allowTransitions) {
      this.weatherTimer -= dt;
      if (this.weatherTimer <= 0) {
        this.activeWeather = this.pickNextWeather();
        this.weatherTimer = this.nextWeatherDuration();
        this.floatingTexts.push({
          x: this.worldW * 0.5,
          y: Math.max(85, this.groundY * 0.28),
          vy: -20,
          text: WEATHER_LABELS[this.activeWeather],
          color: '#FFFFFF',
          life: 1.7,
          maxLife: 1.7,
          scale: 1.15,
        });
        this.emitHUD();
      }
    }

    const blendRate = Math.min(1, dt * 0.55);
    let sum = 0;
    for (const key of ALL_WEATHERS) {
      const target = key === this.activeWeather ? 1 : 0;
      this.weatherWeights[key] += (target - this.weatherWeights[key]) * blendRate;
      sum += this.weatherWeights[key];
    }
    if (sum > 0) {
      for (const key of ALL_WEATHERS) {
        this.weatherWeights[key] /= sum;
      }
    }

    const rainyW = this.weatherWeights.rainy;
    if (rainyW > 0.02) {
      for (const d of this.rainDrops) {
        d.x -= (this.speed * 0.25 + d.speed * 0.28) * dt;
        d.y += d.speed * dt;
        if (d.y > this.groundY) {
          if (Math.random() < rainyW * 0.2 && this.particles.length < 180) {
            this.particles.push({
              x: d.x,
              y: this.groundY - 1,
              vx: -this.speed * 0.35 + (Math.random() - 0.5) * 35,
              vy: -28 - Math.random() * 28,
              size: 2.2,
              endSize: 0.4,
              alpha: 0.55 * rainyW,
              life: 0.18,
              maxLife: 0.18,
              color: '#DBEAFE',
              shape: 'circle',
              rotation: 0,
              vRot: 0,
            });
          }
          d.y = -20 - Math.random() * 80;
          d.x = Math.random() * (this.worldW + 240);
        }
        if (d.x < -40) {
          d.x = this.worldW + Math.random() * 140;
        }
      }

      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) {
        this.lightningAlpha = 0.85;
        this.lightningTimer = 9 + Math.random() * 14;
      }
    }
    if (this.lightningAlpha > 0) {
      this.lightningAlpha = Math.max(0, this.lightningAlpha - dt * 3.4);
    }

    const effectiveSnow = this.worldId === 'snow' ? Math.max(this.weatherWeights.snowy, 0.38) : this.weatherWeights.snowy;
    if (effectiveSnow > 0.02) {
      for (const f of this.snowFlakes) {
        f.x -= this.speed * 0.16 * dt;
        f.y += f.speedY * dt;
        if (f.y > this.groundY + 4) {
          f.y = -12 - Math.random() * 40;
          f.x = Math.random() * (this.worldW + 180);
        }
        if (f.x < -40) {
          f.x = this.worldW + Math.random() * 100;
        }
      }
    }

    const cloudyW = this.weatherWeights.cloudy;
    if (cloudyW > 0.35 && Math.random() < dt * 2.5 * cloudyW && this.particles.length < 180) {
      this.particles.push({
        x: this.worldW + 20,
        y: 40 + Math.random() * (this.groundY - 70),
        vx: -this.speed * 0.65 - 60,
        vy: 18 + Math.random() * 28,
        size: 4.5,
        endSize: 3.5,
        alpha: 0.7 * cloudyW,
        life: 3.2,
        maxLife: 3.2,
        color: Math.random() < 0.5 ? '#4ADE80' : '#FDE047',
        shape: 'leaf',
        rotation: Math.random() * Math.PI,
        vRot: 4,
      });
    }
  }

  private updatePlayer(dt: number, effectiveSpeed: number): void {
    const p = this.player;

    if (p.coyoteTimer > 0) p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
    if (p.jumpBufferTimer > 0) p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
    if (p.invulnerableTimer > 0) p.invulnerableTimer = Math.max(0, p.invulnerableTimer - dt);

    p.squashX += (1 - p.squashX) * Math.min(1, dt * 14);
    p.squashY += (1 - p.squashY) * Math.min(1, dt * 14);

    const speedFactor = effectiveSpeed / BASE_SPEED;
    const windFactor = 1 + (this.weatherWeights.cloudy + this.weatherWeights.rainy) * 0.35;
    p.runPhase += dt * 13 * speedFactor;
    p.scarfPhase += dt * 12.5 * speedFactor * windFactor;
    this.updateBlink(dt);

    if (!p.isGrounded) {
      const activeGravity = p.isFastFalling ? FAST_FALL_GRAVITY : GRAVITY;
      p.vy += activeGravity * dt;
      p.y += p.vy * dt;

      if (p.isSpinning) {
        p.spinAngle += dt * Math.PI * 5.6;
        if (p.spinAngle >= Math.PI * 2) {
          p.spinAngle = 0;
          p.isSpinning = false;
        }
      }

      if (p.y >= this.groundY) {
        p.y = this.groundY;
        const impactVy = p.vy;
        p.vy = 0;
        p.isGrounded = true;
        p.isFastFalling = false;
        p.jumpsUsed = 0;
        p.isSpinning = false;
        p.spinAngle = 0;

        const impactRatio = Math.min(1, impactVy / 900);
        p.squashX = 1 + 0.24 * impactRatio;
        p.squashY = 1 - 0.22 * impactRatio;

        this.spawnDustBurst(p.x, this.groundY, 6);
        this.sound.playLand();

        if (p.jumpBufferTimer > 0) {
          this.tryExecuteJump();
        }
      }
    } else {
      p.y = this.groundY;
      p.coyoteTimer = COYOTE_TIME;

      if (this.particles.length < 140 && Math.random() < dt * 7 * speedFactor) {
        this.particles.push({
          x: p.x - 16,
          y: this.groundY - 2,
          vx: -effectiveSpeed * 0.35 - Math.random() * 40,
          vy: -18 - Math.random() * 25,
          size: 4 + Math.random() * 3,
          endSize: 0.5,
          alpha: 0.45,
          life: 0.28,
          maxLife: 0.28,
          color: this.worldId === 'snow' || this.weatherWeights.snowy > 0.5 ? '#F8FAFC' : '#FEF3C7',
          shape: 'circle',
          rotation: 0,
          vRot: 0,
        });
      }
    }
  }

  private updateBlink(dt: number): void {
    const p = this.player;
    p.blinkTimer -= dt;
    if (p.blinkTimer <= 0) {
      if (p.isBlinking) {
        p.isBlinking = false;
        p.blinkTimer = 2.2 + Math.random() * 2.6;
      } else {
        p.isBlinking = true;
        p.blinkTimer = 0.12;
      }
    }
  }

  private updateScenery(worldSpeed: number, dt: number): void {
    const cloudSpeedBoost = 1 + (this.weatherWeights.cloudy + this.weatherWeights.rainy) * 0.85;
    for (const cloud of this.clouds) {
      cloud.x -= (worldSpeed * cloud.speedFactor + 12) * cloudSpeedBoost * dt;
      if (cloud.x < -150) {
        cloud.x = this.worldW + 120 + Math.random() * 80;
        cloud.y = 44 + Math.random() * Math.max(90, this.groundY * 0.28);
      }
    }

    for (const island of this.islands) {
      island.x -= worldSpeed * 0.09 * dt;
      if (island.x < -140) {
        island.x = this.worldW + 140 + Math.random() * 140;
        island.y = Math.max(90, this.groundY * 0.28 + Math.random() * 65);
      }
    }

    for (const flower of this.flowers) {
      flower.x -= worldSpeed * dt;
      if (flower.x < -30) {
        flower.x = this.worldW + 40 + Math.random() * 120;
      }
    }

    for (const b of this.butterflies) {
      b.x -= (worldSpeed * 0.48 - b.vx) * dt;
      if (b.x < -40) {
        b.x = this.worldW + 50 + Math.random() * 150;
        b.y = this.groundY - 55 - Math.random() * 120;
      }
    }
  }

  private spawnPowerUpOrb(): void {
    const kind = ALL_POWERUPS[Math.floor(Math.random() * ALL_POWERUPS.length)];
    const x = this.worldW + 90;
    const y = this.groundY - (Math.random() < 0.5 ? 78 : 132);
    this.powerUpOrbs.push({
      id: this.entityIdSeq++,
      kind,
      x,
      y,
      baseY: y,
      radius: 17,
      phase: Math.random() * Math.PI * 2,
      collected: false,
    });
  }

  private spawnWave(effectiveSpeed: number): void {
    const spawnX = this.worldW + 70;
    const speedRatio = Math.min(1, Math.max(0, (this.speed - BASE_SPEED) / (MAX_SPEED - BASE_SPEED)));
    const roll = Math.random();

    // Smooth, fair beginner progression without sudden spikes
    let kind: ObstacleKind = 'stump';
    if (this.distance < 95) {
      kind = roll < 0.65 ? 'stump' : 'bramble';
    } else if (this.distance < 240) {
      if (roll < 0.38) kind = 'stump';
      else if (roll < 0.74) kind = 'bramble';
      else kind = 'totem';
    } else {
      if (roll < 0.28) kind = 'stump';
      else if (roll < 0.54) kind = 'bramble';
      else if (roll < 0.78) kind = 'totem';
      else kind = 'swooper';
    }

    const obs = this.createObstacle(kind, spawnX);
    this.obstacles.push(obs);

    // Balanced coin spawning: slightly less common, slightly trickier arcs, with drought protection
    const forceCoinsForBalance = this.wavesSinceCoins >= 2;
    let spawnedCoinsThisWave = false;

    const obsCoinRoll = Math.random();
    if (kind === 'swooper') {
      if (forceCoinsForBalance || obsCoinRoll < 0.65) {
        const isHighFlyer = obs.y < this.groundY - 95;
        if (isHighFlyer) {
          this.spawnCoinLine(spawnX - 18, this.groundY - 30, 2, 42);
        } else {
          this.spawnCoinArc(spawnX + obs.width * 0.5, this.groundY - 154, 3, 40, 28);
        }
        spawnedCoinsThisWave = true;
      }
    } else if (kind === 'totem') {
      if (forceCoinsForBalance || obsCoinRoll < 0.62) {
        this.spawnCoinArc(spawnX + obs.width * 0.5, this.groundY - 152, 3, 40, 30);
        spawnedCoinsThisWave = true;
      }
    } else if (forceCoinsForBalance || obsCoinRoll < 0.56) {
      this.spawnCoinArc(spawnX + obs.width * 0.5, this.groundY - 114, 3, 38, 24);
      spawnedCoinsThisWave = true;
    }

    let extraWidth = 0;
    if (kind === 'stump' && this.distance > 190 && Math.random() < 0.2 + speedRatio * 0.16) {
      const secondX = spawnX + 52;
      const second = this.createObstacle('stump', secondX);
      this.obstacles.push(second);
      extraWidth = 52;
    }

    // Generous clearable spacing
    const minReactionTime = 0.9 - speedRatio * 0.16;
    const minGap = effectiveSpeed * minReactionTime + 130 + extraWidth;
    const maxGap = minGap + 215;
    this.nextSpawnGap = minGap + Math.random() * (maxGap - minGap);

    if (this.nextSpawnGap > 350 && ((!spawnedCoinsThisWave && forceCoinsForBalance) || Math.random() < 0.44)) {
      const midX = spawnX + extraWidth + this.nextSpawnGap * 0.5;
      const isDoubleJumpBonus = Math.random() < 0.52;
      const peakY = isDoubleJumpBonus ? this.groundY - 166 : this.groundY - 94;
      if (isDoubleJumpBonus) {
        this.spawnCoinArc(midX, peakY, 3, 38, 26);
      } else {
        this.spawnCoinLine(midX - 36, peakY, 3, 36);
      }
      spawnedCoinsThisWave = true;
    }

    this.wavesSinceCoins = spawnedCoinsThisWave ? 0 : this.wavesSinceCoins + 1;
  }

  private createObstacle(kind: ObstacleKind, x: number): Obstacle {
    const id = this.entityIdSeq++;
    if (kind === 'stump') {
      const w = 44;
      const h = 44;
      return { id, kind, x, y: this.groundY - h, width: w, height: h, baseY: this.groundY - h, bobPhase: 0, passed: false };
    }
    if (kind === 'bramble') {
      const w = 56;
      const h = 48;
      return { id, kind, x, y: this.groundY - h, width: w, height: h, baseY: this.groundY - h, bobPhase: 0, passed: false };
    }
    if (kind === 'totem') {
      const w = 42;
      const h = 82;
      return { id, kind, x, y: this.groundY - h, width: w, height: h, baseY: this.groundY - h, bobPhase: 0, passed: false };
    }
    const w = 48;
    const h = 36;
    const highFlight = Math.random() < 0.45;
    const baseY = highFlight ? this.groundY - 112 : this.groundY - 64;
    return {
      id,
      kind,
      x,
      y: baseY,
      width: w,
      height: h,
      baseY,
      bobPhase: Math.random() * Math.PI * 2,
      passed: false,
    };
  }

  private spawnCoinArc(centerX: number, peakY: number, count: number, stepX: number, arcDrop: number): void {
    const half = (count - 1) * 0.5;
    for (let i = 0; i < count; i++) {
      const norm = half > 0 ? (i - half) / half : 0;
      const cx = centerX + (i - half) * stepX;
      const cy = peakY + norm * norm * arcDrop;
      this.coins.push({
        id: this.entityIdSeq++,
        x: cx,
        y: cy,
        baseY: cy,
        radius: 13,
        phase: i * 0.55,
        collected: false,
        value: COIN_BASE_POINTS,
      });
    }
  }

  private spawnCoinLine(startX: number, y: number, count: number, stepX: number): void {
    for (let i = 0; i < count; i++) {
      this.coins.push({
        id: this.entityIdSeq++,
        x: startX + i * stepX,
        y,
        baseY: y,
        radius: 13,
        phase: i * 0.45,
        collected: false,
        value: COIN_BASE_POINTS,
      });
    }
  }

  private checkObstacleCollision(obs: Obstacle): boolean {
    const px1 = this.player.x - 14;
    const px2 = this.player.x + 14;
    const py1 = this.player.y - 44;
    const py2 = this.player.y - 4;

    let padX = 8;
    let padTop = 8;
    let padBottom = 4;

    if (obs.kind === 'bramble') {
      padX = 11;
      padTop = 10;
    } else if (obs.kind === 'totem') {
      padX = 8;
      padTop = 8;
    } else if (obs.kind === 'swooper') {
      padX = 9;
      padTop = 7;
      padBottom = 7;
    }

    const ox1 = obs.x + padX;
    const ox2 = obs.x + obs.width - padX;
    const oy1 = obs.y + padTop;
    const oy2 = obs.y + obs.height - padBottom;

    return px1 < ox2 && px2 > ox1 && py1 < oy2 && py2 > oy1;
  }

  private checkCoinPickup(coin: Coin): boolean {
    const px = this.player.x;
    const py = this.player.y - this.player.height * 0.5;
    const dx = coin.x - px;
    const dy = coin.y - py;
    const pickupRadius = coin.radius + 17;
    return dx * dx + dy * dy <= pickupRadius * pickupRadius;
  }

  private checkOrbPickup(orb: PowerUpOrb): boolean {
    const px = this.player.x;
    const py = this.player.y - this.player.height * 0.5;
    const dx = orb.x - px;
    const dy = orb.y - py;
    const pickupRadius = orb.radius + 26;
    return dx * dx + dy * dy <= pickupRadius * pickupRadius;
  }

  private triggerGameOver(): void {
    this.status = 'GAME_OVER';
    this.gameOverAt = performance.now();
    this.player.hurtTimer = 2.0;
    this.shakeTimer = 0.34;
    this.shakeIntensity = 9;

    const finalScore = this.currentScore();
    if (finalScore >= this.highScore) {
      this.highScore = finalScore;
    }
    if (this.coinsCollected >= this.bestCoins) {
      this.bestCoins = this.coinsCollected;
    }

    this.sound.setMusicState({ ducked: true });
    this.sound.playGameOver();
    this.spawnHitStars(this.player.x, this.player.y - 28);

    this.emitLiveStats();
    this.callbacks.onRunComplete?.({
      score: finalScore,
      distance: Math.floor(this.distance),
      coins: this.coinsCollected,
      coinPoints: this.coinScore,
      obstaclesAvoided: this.obstaclesAvoided,
      powerUpsCollected: this.powerUpsCollectedCount,
      doubleJumps: this.doubleJumpsCount,
      elapsedSeconds: Math.floor(this.runTimeSeconds),
      isNewBest: this.isNewBest,
      pointsEarned: finalScore,
    });

    this.emitHUD();
  }

  private spawnDustBurst(x: number, y: number, count: number): void {
    const dustColor =
      this.worldId === 'snow' || this.weatherWeights.snowy > 0.5 ? '#F8FAFC' : '#FEF3C7';
    for (let i = 0; i < count; i++) {
      const angle = Math.PI + (Math.random() - 0.5) * 1.4;
      const spd = 40 + Math.random() * 90;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 18,
        y: y - 3,
        vx: Math.cos(angle) * spd - 40,
        vy: -15 - Math.random() * 55,
        size: 5 + Math.random() * 4,
        endSize: 0.5,
        alpha: 0.72,
        life: 0.32 + Math.random() * 0.14,
        maxLife: 0.45,
        color: dustColor,
        shape: 'circle',
        rotation: 0,
        vRot: 0,
      });
    }
  }

  private spawnDoubleJumpFX(x: number, y: number): void {
    this.particles.push({
      x,
      y,
      vx: -30,
      vy: 15,
      size: 10,
      endSize: 34,
      alpha: 0.9,
      life: 0.32,
      maxLife: 0.32,
      color: '#2DD4BF',
      shape: 'ring',
      rotation: 0,
      vRot: 0,
    });

    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const spd = 70 + Math.random() * 65;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd * 0.6 + 20,
        size: 6.5,
        endSize: 1,
        alpha: 0.95,
        life: 0.36,
        maxLife: 0.36,
        color: i % 2 === 0 ? '#5EEAD4' : '#FEF08A',
        shape: 'star',
        rotation: Math.random() * Math.PI,
        vRot: 6,
      });
    }
  }

  private spawnCoinSparkles(x: number, y: number): void {
    for (let i = 0; i < 7; i++) {
      const ang = (i / 7) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 65 + Math.random() * 75;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 20,
        size: 6,
        endSize: 0.5,
        alpha: 1,
        life: 0.38,
        maxLife: 0.38,
        color: i % 2 === 0 ? '#FDE047' : '#FFFFFF',
        shape: 'star',
        rotation: Math.random() * Math.PI,
        vRot: 8,
      });
    }
  }

  private spawnPowerUpBurst(x: number, y: number, color: string): void {
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      size: 14,
      endSize: 48,
      alpha: 0.9,
      life: 0.38,
      maxLife: 0.38,
      color,
      shape: 'ring',
      rotation: 0,
      vRot: 0,
    });

    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2;
      const spd = 85 + Math.random() * 90;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 7,
        endSize: 1,
        alpha: 1,
        life: 0.45,
        maxLife: 0.45,
        color: i % 2 === 0 ? color : '#FFFFFF',
        shape: 'star',
        rotation: Math.random() * Math.PI,
        vRot: 7,
      });
    }
  }

  private spawnHitStars(x: number, y: number): void {
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const spd = 90 + Math.random() * 120;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 60,
        size: 8,
        endSize: 1,
        alpha: 1,
        life: 0.55,
        maxLife: 0.55,
        color: i % 2 === 0 ? '#FB7185' : '#FDE047',
        shape: 'star',
        rotation: 0,
        vRot: 7,
      });
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rotation += p.vRot * dt;
    }
  }

  private updateFloatingTexts(dt: number): void {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
        continue;
      }
      ft.y += ft.vy * dt;
    }
  }

  private emitHUD(): void {
    this.callbacks.onHUDChange({
      status: this.status,
      score: this.currentScore(),
      distance: Math.floor(this.distance),
      coins: this.coinsCollected,
      coinPoints: this.coinScore,
      highScore: this.highScore,
      bestCoins: this.bestCoins,
      isNewBest: this.isNewBest,
      speedMultiplier: Number((this.speed / BASE_SPEED).toFixed(1)),
      weather: this.activeWeather,
      world: this.worldId,
      character: this.characterId,
      activePowerUps: { ...this.activePowerUps },
      runTimeSeconds: Math.floor(this.runTimeSeconds),
    });
  }

  private draw(): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(this.dpr * this.scale, 0, 0, this.dpr * this.scale, 0, 0);

    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTimer > 0) {
      const mag = (this.shakeTimer / 0.34) * this.shakeIntensity;
      shakeX = (Math.random() - 0.5) * 2 * mag;
      shakeY = (Math.random() - 0.5) * 2 * mag;
    }

    renderGame({
      ctx,
      worldW: this.worldW,
      worldH: this.worldH,
      groundY: this.groundY,
      time: this.time,
      scrollX: this.scrollX,
      distance: this.distance,
      shakeX,
      shakeY,
      worldId: this.worldId,
      characterId: this.characterId,
      activePowerUps: this.activePowerUps,
      weatherWeights: this.weatherWeights,
      lightningAlpha: this.lightningAlpha,
      rainDrops: this.rainDrops,
      snowFlakes: this.snowFlakes,
      stars: this.stars,
      player: this.player,
      obstacles: this.obstacles,
      coins: this.coins,
      powerUpOrbs: this.powerUpOrbs,
      particles: this.particles,
      floatingTexts: this.floatingTexts,
      clouds: this.clouds,
      islands: this.islands,
      flowers: this.flowers,
      butterflies: this.butterflies,
    });

    ctx.restore();
  }
}
