package com.sunnydash.game.engine;

import android.graphics.Canvas;
import android.graphics.Color;

import com.sunnydash.game.audio.SoundManager;
import com.sunnydash.game.data.GameCatalog;
import com.sunnydash.game.model.GameModels.Butterfly;
import com.sunnydash.game.model.GameModels.Cloud;
import com.sunnydash.game.model.GameModels.Coin;
import com.sunnydash.game.model.GameModels.FloatingText;
import com.sunnydash.game.model.GameModels.Flower;
import com.sunnydash.game.model.GameModels.GameHUDState;
import com.sunnydash.game.model.GameModels.GameStatus;
import com.sunnydash.game.model.GameModels.Obstacle;
import com.sunnydash.game.model.GameModels.ObstacleKind;
import com.sunnydash.game.model.GameModels.Particle;
import com.sunnydash.game.model.GameModels.ParticleShape;
import com.sunnydash.game.model.GameModels.PlayerState;
import com.sunnydash.game.model.GameModels.PowerUpDef;
import com.sunnydash.game.model.GameModels.PowerUpKind;
import com.sunnydash.game.model.GameModels.PowerUpOrb;
import com.sunnydash.game.model.GameModels.RainDrop;
import com.sunnydash.game.model.GameModels.RunSummary;
import com.sunnydash.game.model.GameModels.SkyIsland;
import com.sunnydash.game.model.GameModels.SnowFlake;
import com.sunnydash.game.model.GameModels.StarSpec;
import com.sunnydash.game.model.GameModels.WeatherKind;
import com.sunnydash.game.model.GameModels.WorldId;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Random;

public final class RunnerEngine {

    private static final float GRAVITY = 2160f;
    private static final float FAST_FALL_GRAVITY = 4900f;
    private static final float JUMP_VELOCITY = -775f;
    private static final float DOUBLE_JUMP_VELOCITY = -705f;
    private static final float BASE_SPEED = 260f;
    private static final float MAX_SPEED = 620f;
    private static final float COYOTE_TIME = 0.09f;
    private static final float JUMP_BUFFER_TIME = 0.12f;

    public interface EngineCallbacks {
        void onHUDChange(GameHUDState hud);
        void onLiveStats(int coins, int obstaclesAvoided, int doubleJumps, int powerUpsCollected, int elapsedSeconds, int score);
        void onRunComplete(RunSummary summary);
    }

    private final SoundManager sound;
    private final EngineCallbacks callbacks;
    private final GameRenderer renderer = new GameRenderer();
    private final Random rng = new Random();

    private float scale = 1f;
    private float worldW = 620f;
    private float worldH = 900f;
    private float groundY = 720f;

    private volatile GameStatus status = GameStatus.TITLE_MENU;
    private float time = 0f;
    private float runTimeSeconds = 0f;
    private float scrollX = 0f;
    private float distance = 0f;
    private float speed = BASE_SPEED;
    private int coinScore = 0;
    private int coinsCollected = 0;
    private int obstaclesAvoided = 0;
    private int doubleJumpsCount = 0;
    private int powerUpsCollectedCount = 0;

    private int coinCombo = 0;
    private float coinComboTimer = 0f;
    private int highScore = 0;
    private int bestCoins = 0;
    private int prevHighScore = 0;
    private boolean isNewBest = false;
    private boolean announcedNewBest = false;
    private int nextMilestone = 250;

    private WorldId worldId = WorldId.FOREST;
    private String characterId = "fox_classic";

    private float magnetRemaining = 0f;
    private float doubleCoinsRemaining = 0f;
    private float shieldRemaining = 0f;
    private float speedBoostRemaining = 0f;
    private float powerUpSpawnTimer = 15f;

    private float shakeTimer = 0f;
    private float shakeIntensity = 0f;

    private int entityIdSeq = 1;
    private float nextSpawnGap = 340f;
    private float spawnAccum = 0f;
    private int wavesSinceCoins = 0;

    private WeatherKind activeWeather = WeatherKind.SUNNY;
    private final List<WeatherKind> weatherQueue = new ArrayList<>();
    private float weatherTimer = 40f;
    private final float[] weatherWeights = new float[]{1f, 0f, 0f, 0f}; // SUNNY, CLOUDY, RAINY, SNOWY
    private float lightningTimer = 12f;
    private float lightningAlpha = 0f;

    private PlayerState player = new PlayerState();
    private final List<Obstacle> obstacles = new ArrayList<>();
    private final List<Coin> coins = new ArrayList<>();
    private final List<PowerUpOrb> powerUpOrbs = new ArrayList<>();
    private final List<Particle> particles = new ArrayList<>();
    private final List<FloatingText> floatingTexts = new ArrayList<>();
    private final List<Cloud> clouds = new ArrayList<>();
    private final List<SkyIsland> islands = new ArrayList<>();
    private final List<Flower> flowers = new ArrayList<>();
    private final List<Butterfly> butterflies = new ArrayList<>();
    private final List<RainDrop> rainDrops = new ArrayList<>();
    private final List<SnowFlake> snowFlakes = new ArrayList<>();
    private final List<StarSpec> stars = new ArrayList<>();

    private int hudSyncCounter = 0;
    private float liveStatsAccum = 0f;

    public RunnerEngine(
            SoundManager sound,
            EngineCallbacks callbacks,
            int initialHighScore,
            int initialBestCoins,
            WorldId initialWorld,
            String initialCharacter
    ) {
        this.sound = sound;
        this.callbacks = callbacks;
        this.highScore = initialHighScore;
        this.bestCoins = initialBestCoins;
        this.prevHighScore = initialHighScore;
        this.worldId = initialWorld;
        this.characterId = initialCharacter;
        resetPlayerState();
        initScenery();
        initWeatherParticles();
    }

    public synchronized void syncProfileSelection(int highScore, int bestCoins, WorldId worldId, String characterId) {
        this.highScore = highScore;
        this.bestCoins = bestCoins;
        this.worldId = worldId;
        this.characterId = characterId;
        emitHUD();
    }

    private void resetPlayerState() {
        player = new PlayerState();
        player.x = Math.min(176f, Math.max(88f, worldW * 0.22f));
        player.y = groundY;
    }

    private void initScenery() {
        clouds.clear();
        clouds.add(new Cloud(110f, 72f, 0.9f, 0.08f, 0.88f));
        clouds.add(new Cloud(340f, 112f, 0.72f, 0.06f, 0.78f));
        clouds.add(new Cloud(610f, 60f, 1.05f, 0.1f, 0.9f));
        clouds.add(new Cloud(860f, 128f, 0.78f, 0.07f, 0.82f));
        clouds.add(new Cloud(1050f, 86f, 0.95f, 0.09f, 0.85f));
        clouds.add(new Cloud(220f, 92f, 0.85f, 0.075f, 0.82f));

        islands.clear();
        islands.add(new SkyIsland(240f, 210f, 115f, 0.88f, 0.4f, true));
        islands.add(new SkyIsland(680f, 165f, 92f, 0.74f, 2.3f, false));

        int[] petalPalette = {
                Color.WHITE,
                Color.parseColor("#FDE047"),
                Color.parseColor("#FB7185"),
                Color.parseColor("#C084FC"),
                Color.parseColor("#38BDF8")
        };
        flowers.clear();
        for (int i = 0; i < 18; i++) {
            flowers.add(new Flower(
                    i * 85f + ((i * 29) % 45),
                    10f + ((i * 17) % 14),
                    petalPalette[i % petalPalette.length],
                    5f + (i % 3),
                    i * 0.9f
            ));
        }

        int[] butterflyPalette = {
                Color.parseColor("#F472B6"),
                Color.parseColor("#FACC15"),
                Color.parseColor("#38BDF8"),
                Color.parseColor("#A78BFA")
        };
        butterflies.clear();
        for (int i = 0; i < 4; i++) {
            butterflies.add(new Butterfly(
                    180f + i * 230f,
                    groundY - 75f - (i % 3) * 38f,
                    25f + (i % 2) * 14f,
                    i * 1.7f,
                    butterflyPalette[i % butterflyPalette.length]
            ));
        }

        stars.clear();
        for (int i = 0; i < 45; i++) {
            StarSpec s = new StarSpec();
            s.xFrac = rng.nextFloat();
            s.yFrac = 0.05f + rng.nextFloat() * 0.82f;
            s.radius = 1f + rng.nextFloat() * 1.8f;
            s.twinklePhase = rng.nextFloat() * (float) (Math.PI * 2.0);
            stars.add(s);
        }
    }

    private void initWeatherParticles() {
        rainDrops.clear();
        for (int i = 0; i < 95; i++) {
            RainDrop d = new RainDrop();
            d.x = rng.nextFloat() * 1200f;
            d.y = rng.nextFloat() * 900f;
            d.len = 14f + rng.nextFloat() * 14f;
            d.speed = 620f + rng.nextFloat() * 240f;
            d.alpha = 0.35f + rng.nextFloat() * 0.4f;
            rainDrops.add(d);
        }

        snowFlakes.clear();
        for (int i = 0; i < 75; i++) {
            SnowFlake f = new SnowFlake();
            f.x = rng.nextFloat() * 1200f;
            f.y = rng.nextFloat() * 900f;
            f.radius = 2f + rng.nextFloat() * 3.2f;
            f.speedY = 48f + rng.nextFloat() * 52f;
            f.swayAmp = 10f + rng.nextFloat() * 16f;
            f.swayFreq = 1.2f + rng.nextFloat() * 1.5f;
            f.phase = rng.nextFloat() * (float) (Math.PI * 2.0);
            f.alpha = 0.5f + rng.nextFloat() * 0.45f;
            snowFlakes.add(f);
        }
    }

    public synchronized void resize(int width, int height) {
        if (width <= 0 || height <= 0) return;
        if (width >= height) {
            scale = Math.max(0.55f, Math.min(2.6f, Math.min(height / 450f, width / 840f)));
        } else {
            scale = Math.max(0.45f, Math.min(2.2f, Math.min(width / 540f, height / 780f)));
        }

        worldW = width / scale;
        worldH = height / scale;

        float prevGroundY = groundY;
        float bottomMargin = width >= height
                ? (height < 460 ? 64f : 76f)
                : Math.max(120f, worldH * 0.21f);
        groundY = Math.max(280f, worldH - bottomMargin);

        player.x = width >= height
                ? Math.min(176f, Math.max(88f, worldW * 0.16f))
                : Math.min(148f, Math.max(84f, worldW * 0.20f));
        if (player.isGrounded) {
            player.y = groundY;
        } else {
            player.y += groundY - prevGroundY;
        }

        for (Butterfly b : butterflies) {
            b.y = Math.min(b.y, groundY - 40f);
        }
        for (SkyIsland island : islands) {
            island.y = Math.max(130f, Math.min(island.y, groundY * 0.48f));
        }
    }

    public GameStatus getStatus() {
        return status;
    }

    public synchronized void returnToTitle() {
        status = GameStatus.TITLE_MENU;
        sound.setMusicState(false, false);
        obstacles.clear();
        coins.clear();
        powerUpOrbs.clear();
        particles.clear();
        floatingTexts.clear();
        magnetRemaining = 0f;
        doubleCoinsRemaining = 0f;
        shieldRemaining = 0f;
        speedBoostRemaining = 0f;
        resetPlayerState();
        emitHUD();
    }

    public synchronized void startNewRun() {
        sound.unlock();
        sound.setMusicState(false, false);
        sound.playStart();

        status = GameStatus.PLAYING;
        runTimeSeconds = 0f;
        distance = 0f;
        speed = BASE_SPEED;
        coinScore = 0;
        coinsCollected = 0;
        obstaclesAvoided = 0;
        doubleJumpsCount = 0;
        powerUpsCollectedCount = 0;
        coinCombo = 0;
        coinComboTimer = 0f;
        prevHighScore = highScore;
        isNewBest = false;
        announcedNewBest = false;
        nextMilestone = 250;
        shakeTimer = 0f;
        shakeIntensity = 0f;
        liveStatsAccum = 0f;

        magnetRemaining = 0f;
        doubleCoinsRemaining = 0f;
        shieldRemaining = 0f;
        speedBoostRemaining = 0f;
        powerUpSpawnTimer = 14f + rng.nextFloat() * 8f;

        activeWeather = WeatherKind.SUNNY;
        weatherQueue.clear();
        weatherTimer = nextWeatherDuration();
        weatherWeights[0] = 1f;
        weatherWeights[1] = 0f;
        weatherWeights[2] = 0f;
        weatherWeights[3] = 0f;
        lightningAlpha = 0f;

        obstacles.clear();
        coins.clear();
        powerUpOrbs.clear();
        particles.clear();
        floatingTexts.clear();
        spawnAccum = 0f;
        nextSpawnGap = 280f;
        wavesSinceCoins = 0;

        resetPlayerState();
        spawnDustBurst(player.x, groundY, 8);
        emitHUD();
    }

    public synchronized void activatePowerUp(PowerUpKind kind, boolean fromOrb) {
        if (status != GameStatus.PLAYING) return;
        PowerUpDef def = GameCatalog.getPowerUpDef(kind);
        switch (kind) {
            case MAGNET:
                magnetRemaining = Math.max(magnetRemaining, def.durationSeconds);
                break;
            case DOUBLE_COINS:
                doubleCoinsRemaining = Math.max(doubleCoinsRemaining, def.durationSeconds);
                break;
            case SHIELD:
                shieldRemaining = Math.max(shieldRemaining, def.durationSeconds);
                break;
            case SPEED_BOOST:
                speedBoostRemaining = Math.max(speedBoostRemaining, def.durationSeconds);
                break;
        }
        powerUpsCollectedCount += 1;

        sound.playPowerUp();
        spawnPowerUpBurst(player.x, player.y - 28f, def.color);
        addFloatingText(player.x + 25f, player.y - 82f, -48f, def.name + "!", def.color, 1.1f, 1.1f);

        if (!fromOrb) {
            emitLiveStats();
        }
        emitHUD();
    }

    public synchronized void pause() {
        if (status == GameStatus.PLAYING) {
            status = GameStatus.PAUSED;
            sound.setMusicState(true, false);
            sound.playTick();
            emitHUD();
        }
    }

    public synchronized void resumeFromPause() {
        if (status == GameStatus.PAUSED) {
            status = GameStatus.PLAYING;
            sound.setMusicState(false, false);
            sound.playTick();
            emitHUD();
        }
    }

    public synchronized void togglePause() {
        if (status == GameStatus.PLAYING) {
            pause();
        } else if (status == GameStatus.PAUSED) {
            resumeFromPause();
        }
    }

    public synchronized void pressJump() {
        sound.unlock();
        if (status != GameStatus.PLAYING) return;
        player.isHoldingJump = true;
        player.isFastFalling = false;
        player.jumpBufferTimer = JUMP_BUFFER_TIME;
        tryExecuteJump();
    }

    public synchronized void releaseJump() {
        player.isHoldingJump = false;
        if (status == GameStatus.PLAYING && player.vy < -240f) {
            player.vy *= 0.56f;
        }
    }

    public synchronized void setFastFall(boolean active) {
        if (status != GameStatus.PLAYING) return;
        player.isFastFalling = active;
        if (active && !player.isGrounded && player.vy < 260f) {
            player.vy = Math.max(player.vy, 260f);
        }
    }

    private void tryExecuteJump() {
        if (player.jumpBufferTimer <= 0f) return;

        if (player.isGrounded || (player.coyoteTimer > 0f && player.jumpsUsed == 0)) {
            player.vy = JUMP_VELOCITY;
            player.isGrounded = false;
            player.coyoteTimer = 0f;
            player.jumpBufferTimer = 0f;
            player.jumpsUsed = 1;
            player.squashX = 0.78f;
            player.squashY = 1.24f;
            player.isSpinning = false;
            player.spinAngle = 0f;

            spawnDustBurst(player.x, groundY, 7);
            sound.playJump();
            return;
        }

        if (player.jumpsUsed < player.maxJumps) {
            player.vy = DOUBLE_JUMP_VELOCITY;
            player.jumpsUsed += 1;
            player.jumpBufferTimer = 0f;
            player.squashX = 0.84f;
            player.squashY = 1.18f;
            player.isSpinning = true;
            player.spinAngle = 0f;
            doubleJumpsCount += 1;

            spawnDoubleJumpFX(player.x, player.y - 10f);
            sound.playDoubleJump();
        }
    }

    private int currentScore() {
        return (int) Math.floor(distance * 0.14f) + coinScore;
    }

    public synchronized void step(float dt) {
        time += dt;

        if (status == GameStatus.PAUSED) {
            return;
        }

        if (status == GameStatus.TITLE_MENU) {
            float idleSpeed = 110f;
            scrollX += idleSpeed * dt;
            player.runPhase += dt * 9f;
            player.scarfPhase += dt * 10.5f;
            updateBlink(dt);
            updateScenery(idleSpeed, dt);
            return;
        }

        if (status == GameStatus.GAME_OVER) {
            if (shakeTimer > 0f) shakeTimer = Math.max(0f, shakeTimer - dt);
            if (player.hurtTimer > 0f) player.hurtTimer = Math.max(0f, player.hurtTimer - dt);
            updateWeather(dt, false);
            updateParticles(dt);
            updateFloatingTexts(dt);
            return;
        }

        // PLAYING
        runTimeSeconds += dt;

        float targetSpeed = Math.min(MAX_SPEED, BASE_SPEED + distance * 0.028f);
        speed += (targetSpeed - speed) * Math.min(1f, dt * 1.8f);

        if (magnetRemaining > 0f) magnetRemaining = Math.max(0f, magnetRemaining - dt);
        if (doubleCoinsRemaining > 0f) doubleCoinsRemaining = Math.max(0f, doubleCoinsRemaining - dt);
        if (shieldRemaining > 0f) shieldRemaining = Math.max(0f, shieldRemaining - dt);
        if (speedBoostRemaining > 0f) speedBoostRemaining = Math.max(0f, speedBoostRemaining - dt);

        float boostMult = speedBoostRemaining > 0f ? 1.46f : 1f;
        float effectiveSpeed = speed * boostMult;
        float dx = effectiveSpeed * dt;

        scrollX += dx;
        distance += dx * 0.15f;

        if (coinComboTimer > 0f) {
            coinComboTimer -= dt;
            if (coinComboTimer <= 0f) coinCombo = 0;
        }

        updateWeather(dt, true);
        updatePlayer(dt, effectiveSpeed);
        updateScenery(effectiveSpeed, dt);

        spawnAccum += dx;
        if (spawnAccum >= nextSpawnGap) {
            spawnAccum = 0f;
            spawnWave(effectiveSpeed);
        }

        powerUpSpawnTimer -= dt;
        if (powerUpSpawnTimer <= 0f) {
            powerUpSpawnTimer = 17f + rng.nextFloat() * 10f;
            spawnPowerUpOrb();
        }

        for (int i = powerUpOrbs.size() - 1; i >= 0; i--) {
            PowerUpOrb orb = powerUpOrbs.get(i);
            orb.x -= effectiveSpeed * dt;
            if (!orb.collected && checkOrbPickup(orb)) {
                orb.collected = true;
                activatePowerUp(orb.kind, true);
            }
            if (orb.collected || orb.x < -60f) {
                powerUpOrbs.remove(i);
            }
        }

        for (int i = obstacles.size() - 1; i >= 0; i--) {
            Obstacle obs = obstacles.get(i);
            float obsSpeed = obs.kind == ObstacleKind.SWOOPER ? effectiveSpeed * 1.1f : effectiveSpeed;
            obs.x -= obsSpeed * dt;
            if (obs.kind == ObstacleKind.SWOOPER) {
                obs.y = obs.baseY + (float) Math.sin(time * 5.2f + obs.bobPhase) * 9f;
            }
            if (!obs.passed && obs.x + obs.width < player.x - 16f) {
                obs.passed = true;
                obstaclesAvoided += 1;
            }
            if (!obs.smashed && player.invulnerableTimer <= 0f && checkObstacleCollision(obs)) {
                if (speedBoostRemaining > 0f) {
                    obs.smashed = true;
                    obs.passed = true;
                    obstaclesAvoided += 1;
                    spawnPowerUpBurst(obs.x + obs.width * 0.5f, obs.y + obs.height * 0.5f, Color.parseColor("#8B5CF6"));
                    addFloatingText(obs.x + obs.width * 0.5f, obs.y, -55f, "SMASH!", Color.parseColor("#DDD6FE"), 0.7f, 1.05f);
                    sound.playShieldBreak();
                    obstacles.remove(i);
                    continue;
                }
                if (shieldRemaining > 0f) {
                    shieldRemaining = 0f;
                    player.invulnerableTimer = 1.35f;
                    obs.smashed = true;
                    obs.passed = true;
                    obstaclesAvoided += 1;
                    shakeTimer = 0.22f;
                    shakeIntensity = 6f;
                    spawnPowerUpBurst(player.x, player.y - 26f, Color.parseColor("#38BDF8"));
                    addFloatingText(player.x + 20f, player.y - 78f, -48f, "SHIELD SAVED!", Color.parseColor("#7DD3FC"), 1.05f, 1.12f);
                    sound.playShieldBreak();
                    obstacles.remove(i);
                    emitHUD();
                    continue;
                }
                triggerGameOver();
                return;
            }
            if (obs.x + obs.width < -90f) {
                obstacles.remove(i);
            }
        }

        boolean magnetActive = magnetRemaining > 0f;
        boolean doubleActive = doubleCoinsRemaining > 0f;
        float targetX = player.x;
        float targetY = player.y - player.height * 0.5f;

        for (int i = coins.size() - 1; i >= 0; i--) {
            Coin coin = coins.get(i);
            coin.x -= effectiveSpeed * dt;

            if (!coin.collected && magnetActive) {
                float dxM = targetX - coin.x;
                float dyM = targetY - coin.y;
                float distSq = dxM * dxM + dyM * dyM;
                float magnetRange = 230f;
                if (distSq < magnetRange * magnetRange && distSq > 1f) {
                    float dist = (float) Math.sqrt(distSq);
                    float pullSpeed = 540f + (1f - dist / magnetRange) * 320f;
                    coin.x += (dxM / dist) * pullSpeed * dt;
                    coin.y += (dyM / dist) * pullSpeed * dt;
                }
            }

            if (!coin.collected && checkCoinPickup(coin)) {
                coin.collected = true;
                int pointsAwarded = coin.value * (doubleActive ? 2 : 1);
                coinsCollected += 1;
                coinScore += pointsAwarded;
                coinCombo += 1;
                coinComboTimer = 1.4f;

                sound.playCoin(coinCombo);
                spawnCoinSparkles(coin.x, coin.y);
                addFloatingText(
                        coin.x,
                        coin.y - 12f,
                        -58f,
                        doubleActive ? ("+" + pointsAwarded + " (2x)") : ("+" + pointsAwarded),
                        doubleActive ? Color.parseColor("#FDE047") : Color.parseColor("#FEF08A"),
                        0.72f,
                        doubleActive ? 1.12f : 1f
                );
                emitHUD();
            }

            if (coin.collected || coin.x < -60f) {
                coins.remove(i);
            }
        }

        updateParticles(dt);
        updateFloatingTexts(dt);

        int score = currentScore();
        if (score >= nextMilestone) {
            sound.playMilestone();
            addFloatingText(player.x + 40f, player.y - 95f, -42f, nextMilestone + " PTS!", Color.parseColor("#6EE7B7"), 1.15f, 1.18f);
            nextMilestone += 250;
        }

        if (score > highScore) {
            highScore = score;
            isNewBest = true;
            if (!announcedNewBest && prevHighScore > 0) {
                announcedNewBest = true;
                sound.playMilestone();
                addFloatingText(worldW * 0.5f, Math.max(105f, groundY - 185f), -32f, "NEW HIGH SCORE!", Color.parseColor("#FDE047"), 1.4f, 1.25f);
            }
        }

        if (coinsCollected > bestCoins) {
            bestCoins = coinsCollected;
        }

        liveStatsAccum += dt;
        if (liveStatsAccum >= 0.45f) {
            liveStatsAccum = 0f;
            emitLiveStats();
        }

        hudSyncCounter += 1;
        if (hudSyncCounter >= 4) {
            hudSyncCounter = 0;
            emitHUD();
        }
    }

    public synchronized void render(Canvas canvas) {
        canvas.save();
        canvas.scale(scale, scale);

        float shakeX = 0f;
        float shakeY = 0f;
        if (shakeTimer > 0f) {
            float mag = (shakeTimer / 0.34f) * shakeIntensity;
            shakeX = (rng.nextFloat() - 0.5f) * 2f * mag;
            shakeY = (rng.nextFloat() - 0.5f) * 2f * mag;
        }

        renderer.render(
                canvas,
                worldW,
                worldH,
                groundY,
                time,
                scrollX,
                distance,
                shakeX,
                shakeY,
                worldId,
                characterId,
                magnetRemaining,
                doubleCoinsRemaining,
                shieldRemaining,
                speedBoostRemaining,
                weatherWeights,
                lightningAlpha,
                rainDrops,
                snowFlakes,
                stars,
                player,
                obstacles,
                coins,
                powerUpOrbs,
                particles,
                floatingTexts,
                clouds,
                islands,
                flowers,
                butterflies
        );

        canvas.restore();
    }

    private float nextWeatherDuration() {
        return 32f + rng.nextFloat() * 24f;
    }

    private WeatherKind pickNextWeather() {
        if (weatherQueue.isEmpty()) {
            List<WeatherKind> pool = new ArrayList<>();
            for (WeatherKind w : WeatherKind.values()) {
                if (w != activeWeather) pool.add(w);
            }
            Collections.shuffle(pool, rng);
            weatherQueue.addAll(pool);
        }
        return weatherQueue.remove(0);
    }

    private void updateWeather(float dt, boolean allowTransitions) {
        if (allowTransitions) {
            weatherTimer -= dt;
            if (weatherTimer <= 0f) {
                activeWeather = pickNextWeather();
                weatherTimer = nextWeatherDuration();
                addFloatingText(worldW * 0.5f, Math.max(95f, groundY * 0.28f), -20f, activeWeather.bannerText, Color.WHITE, 1.7f, 1.15f);
                emitHUD();
            }
        }

        float blendRate = Math.min(1f, dt * 0.55f);
        WeatherKind[] all = WeatherKind.values();
        float sum = 0f;
        for (int i = 0; i < all.length; i++) {
            float target = all[i] == activeWeather ? 1f : 0f;
            weatherWeights[i] += (target - weatherWeights[i]) * blendRate;
            sum += weatherWeights[i];
        }
        if (sum > 0f) {
            for (int i = 0; i < all.length; i++) {
                weatherWeights[i] /= sum;
            }
        }

        float rainyW = weatherWeights[2];
        if (rainyW > 0.02f) {
            for (RainDrop d : rainDrops) {
                d.x -= (speed * 0.25f + d.speed * 0.28f) * dt;
                d.y += d.speed * dt;
                if (d.y > groundY) {
                    if (rng.nextFloat() < rainyW * 0.2f && particles.size() < 180) {
                        addParticle(
                                d.x, groundY - 1f,
                                -speed * 0.35f + (rng.nextFloat() - 0.5f) * 35f,
                                -28f - rng.nextFloat() * 28f,
                                2.2f, 0.4f, 0.55f * rainyW, 0.18f, 0.18f,
                                Color.parseColor("#DBEAFE"), ParticleShape.CIRCLE, 0f, 0f
                        );
                    }
                    d.y = -20f - rng.nextFloat() * 80f;
                    d.x = rng.nextFloat() * (worldW + 240f);
                }
                if (d.x < -40f) {
                    d.x = worldW + rng.nextFloat() * 140f;
                }
            }

            lightningTimer -= dt;
            if (lightningTimer <= 0f) {
                lightningAlpha = 0.85f;
                lightningTimer = 9f + rng.nextFloat() * 14f;
            }
        }
        if (lightningAlpha > 0f) {
            lightningAlpha = Math.max(0f, lightningAlpha - dt * 3.4f);
        }

        float effectiveSnow = worldId == WorldId.SNOW ? Math.max(weatherWeights[3], 0.38f) : weatherWeights[3];
        if (effectiveSnow > 0.02f) {
            for (SnowFlake f : snowFlakes) {
                f.x -= speed * 0.16f * dt;
                f.y += f.speedY * dt;
                if (f.y > groundY + 4f) {
                    f.y = -12f - rng.nextFloat() * 40f;
                    f.x = rng.nextFloat() * (worldW + 180f);
                }
                if (f.x < -40f) {
                    f.x = worldW + rng.nextFloat() * 100f;
                }
            }
        }

        float cloudyW = weatherWeights[1];
        if (cloudyW > 0.35f && rng.nextFloat() < dt * 2.5f * cloudyW && particles.size() < 180) {
            addParticle(
                    worldW + 20f,
                    40f + rng.nextFloat() * Math.max(80f, groundY - 70f),
                    -speed * 0.65f - 60f,
                    18f + rng.nextFloat() * 28f,
                    4.5f, 3.5f, 0.7f * cloudyW, 3.2f, 3.2f,
                    rng.nextFloat() < 0.5f ? Color.parseColor("#4ADE80") : Color.parseColor("#FDE047"),
                    ParticleShape.LEAF,
                    rng.nextFloat() * (float) Math.PI,
                    4f
            );
        }
    }

    private void updatePlayer(float dt, float effectiveSpeed) {
        if (player.coyoteTimer > 0f) player.coyoteTimer = Math.max(0f, player.coyoteTimer - dt);
        if (player.jumpBufferTimer > 0f) player.jumpBufferTimer = Math.max(0f, player.jumpBufferTimer - dt);
        if (player.invulnerableTimer > 0f) player.invulnerableTimer = Math.max(0f, player.invulnerableTimer - dt);

        player.squashX += (1f - player.squashX) * Math.min(1f, dt * 14f);
        player.squashY += (1f - player.squashY) * Math.min(1f, dt * 14f);

        float speedFactor = effectiveSpeed / BASE_SPEED;
        float windFactor = 1f + (weatherWeights[1] + weatherWeights[2]) * 0.35f;
        player.runPhase += dt * 13f * speedFactor;
        player.scarfPhase += dt * 12.5f * speedFactor * windFactor;
        updateBlink(dt);

        if (!player.isGrounded) {
            float activeGravity = player.isFastFalling ? FAST_FALL_GRAVITY : GRAVITY;
            player.vy += activeGravity * dt;
            player.y += player.vy * dt;

            if (player.isSpinning) {
                player.spinAngle += dt * (float) Math.PI * 5.6f;
                if (player.spinAngle >= (float) (Math.PI * 2.0)) {
                    player.spinAngle = 0f;
                    player.isSpinning = false;
                }
            }

            if (player.y >= groundY) {
                player.y = groundY;
                float impactVy = player.vy;
                player.vy = 0f;
                player.isGrounded = true;
                player.isFastFalling = false;
                player.jumpsUsed = 0;
                player.isSpinning = false;
                player.spinAngle = 0f;

                float impactRatio = Math.min(1f, impactVy / 900f);
                player.squashX = 1f + 0.24f * impactRatio;
                player.squashY = 1f - 0.22f * impactRatio;

                spawnDustBurst(player.x, groundY, 6);
                sound.playLand();

                if (player.jumpBufferTimer > 0f) {
                    tryExecuteJump();
                }
            }
        } else {
            player.y = groundY;
            player.coyoteTimer = COYOTE_TIME;

            if (rng.nextFloat() < dt * 7f * speedFactor) {
                int dustCol = (worldId == WorldId.SNOW || weatherWeights[3] > 0.5f)
                        ? Color.parseColor("#F8FAFC")
                        : Color.parseColor("#FEF3C7");
                addParticle(
                        player.x - 16f,
                        groundY - 2f,
                        -effectiveSpeed * 0.35f - rng.nextFloat() * 40f,
                        -18f - rng.nextFloat() * 25f,
                        4f + rng.nextFloat() * 3f,
                        0.5f,
                        0.45f,
                        0.28f,
                        0.28f,
                        dustCol,
                        ParticleShape.CIRCLE,
                        0f,
                        0f
                );
            }
        }
    }

    private void updateBlink(float dt) {
        player.blinkTimer -= dt;
        if (player.blinkTimer <= 0f) {
            if (player.isBlinking) {
                player.isBlinking = false;
                player.blinkTimer = 2.2f + rng.nextFloat() * 2.6f;
            } else {
                player.isBlinking = true;
                player.blinkTimer = 0.12f;
            }
        }
    }

    private void updateScenery(float worldSpeed, float dt) {
        float cloudSpeedBoost = 1f + (weatherWeights[1] + weatherWeights[2]) * 0.85f;
        for (Cloud cloud : clouds) {
            cloud.x -= (worldSpeed * cloud.speedFactor + 12f) * cloudSpeedBoost * dt;
            if (cloud.x < -150f) {
                cloud.x = worldW + 120f + rng.nextFloat() * 80f;
                cloud.y = 44f + rng.nextFloat() * Math.max(90f, groundY * 0.28f);
            }
        }

        for (SkyIsland island : islands) {
            island.x -= worldSpeed * 0.09f * dt;
            if (island.x < -140f) {
                island.x = worldW + 140f + rng.nextFloat() * 140f;
                island.y = Math.max(120f, groundY * 0.26f + rng.nextFloat() * 65f);
            }
        }

        for (Flower flower : flowers) {
            flower.x -= worldSpeed * dt;
            if (flower.x < -30f) {
                flower.x = worldW + 40f + rng.nextFloat() * 120f;
            }
        }

        for (Butterfly b : butterflies) {
            b.x -= (worldSpeed * 0.48f - b.vx) * dt;
            if (b.x < -40f) {
                b.x = worldW + 50f + rng.nextFloat() * 150f;
                b.y = groundY - 55f - rng.nextFloat() * 120f;
            }
        }
    }

    private void spawnPowerUpOrb() {
        PowerUpKind[] all = PowerUpKind.values();
        PowerUpKind kind = all[rng.nextInt(all.length)];
        PowerUpOrb orb = new PowerUpOrb();
        orb.id = entityIdSeq++;
        orb.kind = kind;
        orb.x = worldW + 90f;
        orb.y = groundY - (rng.nextFloat() < 0.5f ? 78f : 132f);
        orb.baseY = orb.y;
        orb.radius = 17f;
        orb.phase = rng.nextFloat() * (float) (Math.PI * 2.0);
        orb.collected = false;
        powerUpOrbs.add(orb);
    }

    private void spawnWave(float effectiveSpeed) {
        float spawnX = worldW + 70f;
        float speedRatio = Math.min(1f, Math.max(0f, (speed - BASE_SPEED) / (MAX_SPEED - BASE_SPEED)));
        float roll = rng.nextFloat();

        ObstacleKind kind;
        if (distance < 95f) {
            kind = roll < 0.65f ? ObstacleKind.STUMP : ObstacleKind.BRAMBLE;
        } else if (distance < 240f) {
            if (roll < 0.38f) kind = ObstacleKind.STUMP;
            else if (roll < 0.74f) kind = ObstacleKind.BRAMBLE;
            else kind = ObstacleKind.TOTEM;
        } else {
            if (roll < 0.28f) kind = ObstacleKind.STUMP;
            else if (roll < 0.54f) kind = ObstacleKind.BRAMBLE;
            else if (roll < 0.78f) kind = ObstacleKind.TOTEM;
            else kind = ObstacleKind.SWOOPER;
        }

        Obstacle obs = createObstacle(kind, spawnX);
        obstacles.add(obs);

        boolean forceCoins = wavesSinceCoins >= 2;
        boolean spawnedCoins = false;
        float obsCoinRoll = rng.nextFloat();

        if (kind == ObstacleKind.SWOOPER) {
            if (forceCoins || obsCoinRoll < 0.65f) {
                boolean isHighFlyer = obs.y < groundY - 95f;
                if (isHighFlyer) {
                    spawnCoinLine(spawnX - 18f, groundY - 30f, 2, 42f);
                } else {
                    spawnCoinArc(spawnX + obs.width * 0.5f, groundY - 154f, 3, 40f, 28f);
                }
                spawnedCoins = true;
            }
        } else if (kind == ObstacleKind.TOTEM) {
            if (forceCoins || obsCoinRoll < 0.62f) {
                spawnCoinArc(spawnX + obs.width * 0.5f, groundY - 152f, 3, 40f, 30f);
                spawnedCoins = true;
            }
        } else if (forceCoins || obsCoinRoll < 0.56f) {
            spawnCoinArc(spawnX + obs.width * 0.5f, groundY - 114f, 3, 38f, 24f);
            spawnedCoins = true;
        }

        float extraWidth = 0f;
        if (kind == ObstacleKind.STUMP && distance > 190f && rng.nextFloat() < 0.2f + speedRatio * 0.16f) {
            obstacles.add(createObstacle(ObstacleKind.STUMP, spawnX + 52f));
            extraWidth = 52f;
        }

        float minReactionTime = 0.9f - speedRatio * 0.16f;
        float minGap = effectiveSpeed * minReactionTime + 130f + extraWidth;
        float maxGap = minGap + 215f;
        nextSpawnGap = minGap + rng.nextFloat() * (maxGap - minGap);

        if (nextSpawnGap > 350f && ((!spawnedCoins && forceCoins) || rng.nextFloat() < 0.44f)) {
            float midX = spawnX + extraWidth + nextSpawnGap * 0.5f;
            boolean isDoubleJumpBonus = rng.nextFloat() < 0.52f;
            float peakY = isDoubleJumpBonus ? groundY - 166f : groundY - 94f;
            if (isDoubleJumpBonus) {
                spawnCoinArc(midX, peakY, 3, 38f, 26f);
            } else {
                spawnCoinLine(midX - 36f, peakY, 3, 36f);
            }
            spawnedCoins = true;
        }

        wavesSinceCoins = spawnedCoins ? 0 : (wavesSinceCoins + 1);
    }

    private Obstacle createObstacle(ObstacleKind kind, float x) {
        Obstacle obs = new Obstacle();
        obs.id = entityIdSeq++;
        obs.kind = kind;
        obs.x = x;
        obs.passed = false;
        if (kind == ObstacleKind.STUMP) {
            obs.width = 44f;
            obs.height = 44f;
            obs.y = groundY - obs.height;
            obs.baseY = obs.y;
        } else if (kind == ObstacleKind.BRAMBLE) {
            obs.width = 56f;
            obs.height = 48f;
            obs.y = groundY - obs.height;
            obs.baseY = obs.y;
        } else if (kind == ObstacleKind.TOTEM) {
            obs.width = 42f;
            obs.height = 82f;
            obs.y = groundY - obs.height;
            obs.baseY = obs.y;
        } else {
            obs.width = 48f;
            obs.height = 36f;
            boolean highFlight = rng.nextFloat() < 0.45f;
            obs.baseY = highFlight ? groundY - 112f : groundY - 64f;
            obs.y = obs.baseY;
            obs.bobPhase = rng.nextFloat() * (float) (Math.PI * 2.0);
        }
        return obs;
    }

    private void spawnCoinArc(float centerX, float peakY, int count, float stepX, float arcDrop) {
        float half = (count - 1) * 0.5f;
        for (int i = 0; i < count; i++) {
            float norm = half > 0f ? (i - half) / half : 0f;
            float cx = centerX + (i - half) * stepX;
            float cy = peakY + norm * norm * arcDrop;
            Coin c = new Coin();
            c.id = entityIdSeq++;
            c.x = cx;
            c.y = cy;
            c.baseY = cy;
            c.radius = 13f;
            c.phase = i * 0.55f;
            c.collected = false;
            c.value = GameCatalog.COIN_BASE_POINTS;
            coins.add(c);
        }
    }

    private void spawnCoinLine(float startX, float y, int count, float stepX) {
        for (int i = 0; i < count; i++) {
            Coin c = new Coin();
            c.id = entityIdSeq++;
            c.x = startX + i * stepX;
            c.y = y;
            c.baseY = y;
            c.radius = 13f;
            c.phase = i * 0.45f;
            c.collected = false;
            c.value = GameCatalog.COIN_BASE_POINTS;
            coins.add(c);
        }
    }

    private boolean checkObstacleCollision(Obstacle obs) {
        float px1 = player.x - 14f;
        float px2 = player.x + 14f;
        float py1 = player.y - 44f;
        float py2 = player.y - 4f;

        float padX = 8f;
        float padTop = 8f;
        float padBottom = 4f;
        if (obs.kind == ObstacleKind.BRAMBLE) {
            padX = 11f;
            padTop = 10f;
        } else if (obs.kind == ObstacleKind.SWOOPER) {
            padX = 9f;
            padTop = 7f;
            padBottom = 7f;
        }

        float ox1 = obs.x + padX;
        float ox2 = obs.x + obs.width - padX;
        float oy1 = obs.y + padTop;
        float oy2 = obs.y + obs.height - padBottom;

        return px1 < ox2 && px2 > ox1 && py1 < oy2 && py2 > oy1;
    }

    private boolean checkCoinPickup(Coin coin) {
        float px = player.x;
        float py = player.y - player.height * 0.5f;
        float dx = coin.x - px;
        float dy = coin.y - py;
        float r = coin.radius + 17f;
        return dx * dx + dy * dy <= r * r;
    }

    private boolean checkOrbPickup(PowerUpOrb orb) {
        float px = player.x;
        float py = player.y - player.height * 0.5f;
        float dx = orb.x - px;
        float dy = orb.y - py;
        float r = orb.radius + 26f;
        return dx * dx + dy * dy <= r * r;
    }

    private void triggerGameOver() {
        status = GameStatus.GAME_OVER;
        player.hurtTimer = 2.0f;
        shakeTimer = 0.34f;
        shakeIntensity = 9f;

        int finalScore = currentScore();
        if (finalScore >= highScore) highScore = finalScore;
        if (coinsCollected >= bestCoins) bestCoins = coinsCollected;

        sound.setMusicState(false, true);
        sound.playGameOver();
        spawnHitStars(player.x, player.y - 28f);

        emitLiveStats();
        callbacks.onRunComplete(new RunSummary(
                finalScore,
                (int) Math.floor(distance),
                coinsCollected,
                coinScore,
                obstaclesAvoided,
                powerUpsCollectedCount,
                doubleJumpsCount,
                (int) Math.floor(runTimeSeconds),
                isNewBest,
                finalScore
        ));
        emitHUD();
    }

    private void spawnDustBurst(float x, float y, int count) {
        int dustCol = (worldId == WorldId.SNOW || weatherWeights[3] > 0.5f)
                ? Color.parseColor("#F8FAFC")
                : Color.parseColor("#FEF3C7");
        for (int i = 0; i < count; i++) {
            float angle = (float) Math.PI + (rng.nextFloat() - 0.5f) * 1.4f;
            float spd = 40f + rng.nextFloat() * 90f;
            addParticle(
                    x + (rng.nextFloat() - 0.5f) * 18f,
                    y - 3f,
                    (float) Math.cos(angle) * spd - 40f,
                    -15f - rng.nextFloat() * 55f,
                    5f + rng.nextFloat() * 4f,
                    0.5f,
                    0.72f,
                    0.32f + rng.nextFloat() * 0.14f,
                    0.45f,
                    dustCol,
                    ParticleShape.CIRCLE,
                    0f,
                    0f
            );
        }
    }

    private void spawnDoubleJumpFX(float x, float y) {
        addParticle(x, y, -30f, 15f, 10f, 34f, 0.9f, 0.32f, 0.32f,
                Color.parseColor("#2DD4BF"), ParticleShape.RING, 0f, 0f);
        for (int i = 0; i < 8; i++) {
            float ang = (i / 8f) * (float) Math.PI * 2f;
            float spd = 70f + rng.nextFloat() * 65f;
            addParticle(
                    x, y,
                    (float) Math.cos(ang) * spd,
                    (float) Math.sin(ang) * spd * 0.6f + 20f,
                    6.5f, 1f, 0.95f, 0.36f, 0.36f,
                    i % 2 == 0 ? Color.parseColor("#5EEAD4") : Color.parseColor("#FEF08A"),
                    ParticleShape.STAR,
                    rng.nextFloat() * (float) Math.PI,
                    6f
            );
        }
    }

    private void spawnCoinSparkles(float x, float y) {
        for (int i = 0; i < 7; i++) {
            float ang = (i / 7f) * (float) Math.PI * 2f + rng.nextFloat() * 0.4f;
            float spd = 65f + rng.nextFloat() * 75f;
            addParticle(
                    x, y,
                    (float) Math.cos(ang) * spd,
                    (float) Math.sin(ang) * spd - 20f,
                    6f, 0.5f, 1f, 0.38f, 0.38f,
                    i % 2 == 0 ? Color.parseColor("#FDE047") : Color.WHITE,
                    ParticleShape.STAR,
                    rng.nextFloat() * (float) Math.PI,
                    8f
            );
        }
    }

    private void spawnPowerUpBurst(float x, float y, int color) {
        addParticle(x, y, 0f, 0f, 14f, 48f, 0.9f, 0.38f, 0.38f,
                color, ParticleShape.RING, 0f, 0f);
        for (int i = 0; i < 10; i++) {
            float ang = (i / 10f) * (float) Math.PI * 2f;
            float spd = 85f + rng.nextFloat() * 90f;
            addParticle(
                    x, y,
                    (float) Math.cos(ang) * spd,
                    (float) Math.sin(ang) * spd,
                    7f, 1f, 1f, 0.45f, 0.45f,
                    i % 2 == 0 ? color : Color.WHITE,
                    ParticleShape.STAR,
                    rng.nextFloat() * (float) Math.PI,
                    7f
            );
        }
    }

    private void spawnHitStars(float x, float y) {
        for (int i = 0; i < 12; i++) {
            float ang = (i / 12f) * (float) Math.PI * 2f;
            float spd = 90f + rng.nextFloat() * 120f;
            addParticle(
                    x, y,
                    (float) Math.cos(ang) * spd,
                    (float) Math.sin(ang) * spd - 60f,
                    8f, 1f, 1f, 0.55f, 0.55f,
                    i % 2 == 0 ? Color.parseColor("#FB7185") : Color.parseColor("#FDE047"),
                    ParticleShape.STAR,
                    0f,
                    7f
            );
        }
    }

    private void addParticle(float x, float y, float vx, float vy, float size, float endSize,
                             float alpha, float life, float maxLife, int color,
                             ParticleShape shape, float rotation, float vRot) {
        Particle p = new Particle();
        p.x = x;
        p.y = y;
        p.vx = vx;
        p.vy = vy;
        p.size = size;
        p.endSize = endSize;
        p.alpha = alpha;
        p.life = life;
        p.maxLife = maxLife;
        p.color = color;
        p.shape = shape;
        p.rotation = rotation;
        p.vRot = vRot;
        particles.add(p);
    }

    private void addFloatingText(float x, float y, float vy, String text, int color, float life, float scale) {
        FloatingText ft = new FloatingText();
        ft.x = x;
        ft.y = y;
        ft.vy = vy;
        ft.text = text;
        ft.color = color;
        ft.life = life;
        ft.maxLife = life;
        ft.scale = scale;
        floatingTexts.add(ft);
    }

    private void updateParticles(float dt) {
        for (int i = particles.size() - 1; i >= 0; i--) {
            Particle p = particles.get(i);
            p.life -= dt;
            if (p.life <= 0f) {
                particles.remove(i);
                continue;
            }
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.rotation += p.vRot * dt;
        }
    }

    private void updateFloatingTexts(float dt) {
        for (int i = floatingTexts.size() - 1; i >= 0; i--) {
            FloatingText ft = floatingTexts.get(i);
            ft.life -= dt;
            if (ft.life <= 0f) {
                floatingTexts.remove(i);
                continue;
            }
            ft.y += ft.vy * dt;
        }
    }

    private void emitLiveStats() {
        callbacks.onLiveStats(
                coinsCollected,
                obstaclesAvoided,
                doubleJumpsCount,
                powerUpsCollectedCount,
                (int) Math.floor(runTimeSeconds),
                currentScore()
        );
    }

    private void emitHUD() {
        callbacks.onHUDChange(new GameHUDState(
                status,
                currentScore(),
                (int) Math.floor(distance),
                coinsCollected,
                coinScore,
                highScore,
                bestCoins,
                isNewBest,
                Math.round((speed / BASE_SPEED) * 10f) / 10f,
                activeWeather,
                worldId,
                characterId,
                magnetRemaining,
                doubleCoinsRemaining,
                shieldRemaining,
                speedBoostRemaining,
                (int) Math.floor(runTimeSeconds)
        ));
    }
}
