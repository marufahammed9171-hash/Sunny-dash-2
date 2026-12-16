package com.sunnydash.game.model;

import android.graphics.Color;

import java.util.ArrayList;
import java.util.EnumMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

public final class GameModels {

    private GameModels() {}

    public enum GameStatus {
        TITLE_MENU,
        PLAYING,
        PAUSED,
        GAME_OVER
    }

    public enum WeatherKind {
        SUNNY("sunny", "Sunny", "Sunny Skies"),
        CLOUDY("cloudy", "Cloudy", "Cloudy Breeze"),
        RAINY("rainy", "Rainy", "Rain Shower"),
        SNOWY("snowy", "Snowy", "Snowfall");

        public final String key;
        public final String label;
        public final String bannerText;

        WeatherKind(String key, String label, String bannerText) {
            this.key = key;
            this.label = label;
            this.bannerText = bannerText;
        }
    }

    public enum WorldId {
        FOREST("forest"),
        DESERT("desert"),
        SNOW("snow"),
        NIGHT("night");

        public final String id;

        WorldId(String id) {
            this.id = id;
        }

        public static WorldId fromId(String id) {
            for (WorldId w : values()) {
                if (w.id.equals(id)) return w;
            }
            return FOREST;
        }
    }

    public enum PowerUpKind {
        MAGNET("magnet"),
        DOUBLE_COINS("double_coins"),
        SHIELD("shield"),
        SPEED_BOOST("speed_boost");

        public final String id;

        PowerUpKind(String id) {
            this.id = id;
        }

        public static PowerUpKind fromId(String id) {
            for (PowerUpKind p : values()) {
                if (p.id.equals(id)) return p;
            }
            return MAGNET;
        }
    }

    public enum ObstacleKind {
        STUMP,
        BRAMBLE,
        TOTEM,
        SWOOPER
    }

    public enum MissionMetric {
        COINS("coins"),
        SURVIVE_SECONDS("survive_seconds"),
        AVOID_OBSTACLES("avoid_obstacles"),
        DOUBLE_JUMPS("double_jumps"),
        COLLECT_POWERUPS("collect_powerups"),
        RUN_SCORE("run_score");

        public final String id;

        MissionMetric(String id) {
            this.id = id;
        }

        public static MissionMetric fromId(String id) {
            for (MissionMetric m : values()) {
                if (m.id.equals(id)) return m;
            }
            return COINS;
        }
    }

    public enum ParticleShape {
        CIRCLE,
        STAR,
        RING,
        LEAF
    }

    public static final class CharacterDef {
        public final String id;
        public final String name;
        public final String species;
        public final String description;
        public final int price;
        public final int unlockAfterDays;
        public final int furPrimary;
        public final int furSecondary;
        public final int furCream;
        public final int pawColor;
        public final int scarfPrimary;
        public final int scarfSecondary;
        public final int earInner;

        public CharacterDef(
                String id,
                String name,
                String species,
                String description,
                int price,
                int unlockAfterDays,
                String furPrimaryHex,
                String furSecondaryHex,
                String furCreamHex,
                String pawColorHex,
                String scarfPrimaryHex,
                String scarfSecondaryHex,
                String earInnerHex
        ) {
            this.id = id;
            this.name = name;
            this.species = species;
            this.description = description;
            this.price = price;
            this.unlockAfterDays = unlockAfterDays;
            this.furPrimary = Color.parseColor(furPrimaryHex);
            this.furSecondary = Color.parseColor(furSecondaryHex);
            this.furCream = Color.parseColor(furCreamHex);
            this.pawColor = Color.parseColor(pawColorHex);
            this.scarfPrimary = Color.parseColor(scarfPrimaryHex);
            this.scarfSecondary = Color.parseColor(scarfSecondaryHex);
            this.earInner = Color.parseColor(earInnerHex);
        }

        public boolean isTimeLocked() {
            return unlockAfterDays > 0;
        }
    }

    public static final class WorldDef {
        public final WorldId id;
        public final String name;
        public final String subtitle;
        public final int price;
        public final String unlockHint;
        public final int previewSky;
        public final int previewGround;
        public final int accentColor;

        public WorldDef(
                WorldId id,
                String name,
                String subtitle,
                int price,
                String unlockHint,
                String previewSkyHex,
                String previewGroundHex,
                String accentColorHex
        ) {
            this.id = id;
            this.name = name;
            this.subtitle = subtitle;
            this.price = price;
            this.unlockHint = unlockHint;
            this.previewSky = Color.parseColor(previewSkyHex);
            this.previewGround = Color.parseColor(previewGroundHex);
            this.accentColor = Color.parseColor(accentColorHex);
        }
    }

    public static final class PowerUpDef {
        public final PowerUpKind kind;
        public final String name;
        public final String description;
        public final float durationSeconds;
        public final int price;
        public final int color;
        public final int bgColor;

        public PowerUpDef(
                PowerUpKind kind,
                String name,
                String description,
                float durationSeconds,
                int price,
                String colorHex,
                String bgColorHex
        ) {
            this.kind = kind;
            this.name = name;
            this.description = description;
            this.durationSeconds = durationSeconds;
            this.price = price;
            this.color = Color.parseColor(colorHex);
            this.bgColor = Color.parseColor(bgColorHex);
        }
    }

    public static final class MissionTemplate {
        public final String id;
        public final String title;
        public final MissionMetric metric;
        public final int target;
        public final int reward;

        public MissionTemplate(String id, String title, MissionMetric metric, int target, int reward) {
            this.id = id;
            this.title = title;
            this.metric = metric;
            this.target = target;
            this.reward = reward;
        }
    }

    public static final class DailyMissionState {
        public String id;
        public String title;
        public MissionMetric metric;
        public int target;
        public int progress;
        public int reward;
        public boolean completed;

        public DailyMissionState(
                String id,
                String title,
                MissionMetric metric,
                int target,
                int progress,
                int reward,
                boolean completed
        ) {
            this.id = id;
            this.title = title;
            this.metric = metric;
            this.target = target;
            this.progress = progress;
            this.reward = reward;
            this.completed = completed;
        }
    }

    public static final class AchievementDef {
        public final String id;
        public final String title;
        public final String description;
        public final int reward;

        public AchievementDef(String id, String title, String description, int reward) {
            this.id = id;
            this.title = title;
            this.description = description;
            this.reward = reward;
        }
    }

    public static final class SaveData {
        public int version = 2;
        public long firstLaunchTimestamp;
        public String playerName = "Explorer";
        public int pointsBalance;
        public int lifetimePoints;
        public int highScore;
        public int bestCoins;
        public int totalCoins;
        public int gamesPlayed;
        public int totalObstaclesAvoided;
        public int totalPowerUpsUsed;
        public int completedMissionsTotal;
        public String selectedCharacter = "fox_classic";
        public final List<String> unlockedCharacters = new ArrayList<>();
        public WorldId selectedWorld = WorldId.FOREST;
        public final List<WorldId> unlockedWorlds = new ArrayList<>();
        public final List<WorldId> visitedWorlds = new ArrayList<>();
        public final Map<PowerUpKind, Integer> powerUpInventory = new EnumMap<>(PowerUpKind.class);
        public final Set<String> unlockedAchievements = new HashSet<>();
        public String dailyMissionsDate = "";
        public final List<DailyMissionState> dailyMissions = new ArrayList<>();
    }

    public static final class PlayerState {
        public float x;
        public float y;
        public float vy;
        public float width = 44f;
        public float height = 54f;
        public int jumpsUsed;
        public int maxJumps = 2;
        public boolean isGrounded = true;
        public boolean isHoldingJump;
        public boolean isFastFalling;
        public float coyoteTimer;
        public float jumpBufferTimer;
        public float squashX = 1f;
        public float squashY = 1f;
        public float spinAngle;
        public boolean isSpinning;
        public float runPhase;
        public float scarfPhase;
        public float blinkTimer = 2.5f;
        public boolean isBlinking;
        public float hurtTimer;
        public float invulnerableTimer;
    }

    public static final class Obstacle {
        public int id;
        public ObstacleKind kind;
        public float x;
        public float y;
        public float width;
        public float height;
        public float baseY;
        public float bobPhase;
        public boolean passed;
        public boolean smashed;
    }

    public static final class Coin {
        public int id;
        public float x;
        public float y;
        public float baseY;
        public float radius = 13f;
        public float phase;
        public boolean collected;
        public int value = 1;
    }

    public static final class PowerUpOrb {
        public int id;
        public PowerUpKind kind;
        public float x;
        public float y;
        public float baseY;
        public float radius = 17f;
        public float phase;
        public boolean collected;
    }

    public static final class Particle {
        public float x;
        public float y;
        public float vx;
        public float vy;
        public float size;
        public float endSize;
        public float alpha;
        public float life;
        public float maxLife;
        public int color;
        public ParticleShape shape;
        public float rotation;
        public float vRot;
    }

    public static final class FloatingText {
        public float x;
        public float y;
        public float vy;
        public String text;
        public int color;
        public float life;
        public float maxLife;
        public float scale;
    }

    public static final class Cloud {
        public float x;
        public float y;
        public float scale;
        public float speedFactor;
        public float opacity;

        public Cloud(float x, float y, float scale, float speedFactor, float opacity) {
            this.x = x;
            this.y = y;
            this.scale = scale;
            this.speedFactor = speedFactor;
            this.opacity = opacity;
        }
    }

    public static final class SkyIsland {
        public float x;
        public float y;
        public float width;
        public float scale;
        public float bobPhase;
        public boolean hasWaterfall;

        public SkyIsland(float x, float y, float width, float scale, float bobPhase, boolean hasWaterfall) {
            this.x = x;
            this.y = y;
            this.width = width;
            this.scale = scale;
            this.bobPhase = bobPhase;
            this.hasWaterfall = hasWaterfall;
        }
    }

    public static final class Flower {
        public float x;
        public float yOffset;
        public int petalColor;
        public float size;
        public float swayPhase;

        public Flower(float x, float yOffset, int petalColor, float size, float swayPhase) {
            this.x = x;
            this.yOffset = yOffset;
            this.petalColor = petalColor;
            this.size = size;
            this.swayPhase = swayPhase;
        }
    }

    public static final class Butterfly {
        public float x;
        public float y;
        public float vx;
        public float phase;
        public int color;

        public Butterfly(float x, float y, float vx, float phase, int color) {
            this.x = x;
            this.y = y;
            this.vx = vx;
            this.phase = phase;
            this.color = color;
        }
    }

    public static final class RainDrop {
        public float x;
        public float y;
        public float len;
        public float speed;
        public float alpha;
    }

    public static final class SnowFlake {
        public float x;
        public float y;
        public float radius;
        public float speedY;
        public float swayAmp;
        public float swayFreq;
        public float phase;
        public float alpha;
    }

    public static final class StarSpec {
        public float xFrac;
        public float yFrac;
        public float radius;
        public float twinklePhase;
    }

    public static final class RunSummary {
        public final int score;
        public final int distance;
        public final int coins;
        public final int coinPoints;
        public final int obstaclesAvoided;
        public final int powerUpsCollected;
        public final int doubleJumps;
        public final int elapsedSeconds;
        public final boolean isNewBest;
        public final int pointsEarned;

        public RunSummary(
                int score,
                int distance,
                int coins,
                int coinPoints,
                int obstaclesAvoided,
                int powerUpsCollected,
                int doubleJumps,
                int elapsedSeconds,
                boolean isNewBest,
                int pointsEarned
        ) {
            this.score = score;
            this.distance = distance;
            this.coins = coins;
            this.coinPoints = coinPoints;
            this.obstaclesAvoided = obstaclesAvoided;
            this.powerUpsCollected = powerUpsCollected;
            this.doubleJumps = doubleJumps;
            this.elapsedSeconds = elapsedSeconds;
            this.isNewBest = isNewBest;
            this.pointsEarned = pointsEarned;
        }
    }

    public static final class GameHUDState {
        public final GameStatus status;
        public final int score;
        public final int distance;
        public final int coins;
        public final int coinPoints;
        public final int highScore;
        public final int bestCoins;
        public final boolean isNewBest;
        public final float speedMultiplier;
        public final WeatherKind weather;
        public final WorldId world;
        public final String characterId;
        public final float magnetRemaining;
        public final float doubleCoinsRemaining;
        public final float shieldRemaining;
        public final float speedBoostRemaining;
        public final int runTimeSeconds;

        public GameHUDState(
                GameStatus status,
                int score,
                int distance,
                int coins,
                int coinPoints,
                int highScore,
                int bestCoins,
                boolean isNewBest,
                float speedMultiplier,
                WeatherKind weather,
                WorldId world,
                String characterId,
                float magnetRemaining,
                float doubleCoinsRemaining,
                float shieldRemaining,
                float speedBoostRemaining,
                int runTimeSeconds
        ) {
            this.status = status;
            this.score = score;
            this.distance = distance;
            this.coins = coins;
            this.coinPoints = coinPoints;
            this.highScore = highScore;
            this.bestCoins = bestCoins;
            this.isNewBest = isNewBest;
            this.speedMultiplier = speedMultiplier;
            this.weather = weather;
            this.world = world;
            this.characterId = characterId;
            this.magnetRemaining = magnetRemaining;
            this.doubleCoinsRemaining = doubleCoinsRemaining;
            this.shieldRemaining = shieldRemaining;
            this.speedBoostRemaining = speedBoostRemaining;
            this.runTimeSeconds = runTimeSeconds;
        }
    }
}
