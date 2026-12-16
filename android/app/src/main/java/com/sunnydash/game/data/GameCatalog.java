package com.sunnydash.game.data;

import com.sunnydash.game.model.GameModels.AchievementDef;
import com.sunnydash.game.model.GameModels.CharacterDef;
import com.sunnydash.game.model.GameModels.MissionMetric;
import com.sunnydash.game.model.GameModels.MissionTemplate;
import com.sunnydash.game.model.GameModels.PowerUpDef;
import com.sunnydash.game.model.GameModels.PowerUpKind;
import com.sunnydash.game.model.GameModels.WorldDef;
import com.sunnydash.game.model.GameModels.WorldId;

import java.util.Arrays;
import java.util.Collections;
import java.util.List;

public final class GameCatalog {

    public static final int COIN_BASE_POINTS = 1;

    private GameCatalog() {}

    public static final List<CharacterDef> CHARACTERS = Collections.unmodifiableList(Arrays.asList(
            new CharacterDef(
                    "fox_classic",
                    "Pip the Fox",
                    "fox",
                    "Bouncy sunlit meadow runner with a bright teal scarf.",
                    0,
                    0,
                    "#F97316", "#C2410C", "#FFF7ED", "#431407", "#14B8A6", "#0D9488", "#FDA4AF"
            ),
            new CharacterDef(
                    "fox_golden",
                    "Amber Trail Fox",
                    "fox",
                    "Golden-furred sprinter wearing a bold crimson scarf.",
                    75,
                    0,
                    "#F59E0B", "#B45309", "#FEFCE8", "#451A03", "#EF4444", "#B91C1C", "#FDE68A"
            ),
            new CharacterDef(
                    "fox_arctic",
                    "Frosty Arctic Fox",
                    "fox",
                    "Fluffy snow-white fox built for icy peaks and winter runs.",
                    140,
                    0,
                    "#F1F5F9", "#CBD5E1", "#FFFFFF", "#475569", "#38BDF8", "#0284C7", "#BAE6FD"
            ),
            new CharacterDef(
                    "bunny_clover",
                    "Clover Bunny",
                    "bunny",
                    "Tall floppy ears and a speedy spring in every double jump.",
                    220,
                    0,
                    "#DDD6FE", "#A78BFA", "#FAF5FF", "#5B21B6", "#EC4899", "#BE185D", "#FBCFE8"
            ),
            new CharacterDef(
                    "corgi_biscuit",
                    "Biscuit Corgi",
                    "corgi",
                    "Cheerful little corgi with happy paws and big adventure energy.",
                    320,
                    0,
                    "#FB923C", "#C2410C", "#FFFFFF", "#7C2D12", "#22C55E", "#15803D", "#FED7AA"
            ),
            new CharacterDef(
                    "cat_midnight",
                    "Nova Star Cat",
                    "cat",
                    "Sleek twilight cat who shines brightest under the night sky.",
                    450,
                    0,
                    "#312E81", "#1E1B4B", "#E0E7FF", "#0F172A", "#FACC15", "#CA8A04", "#C4B5FD"
            ),
            new CharacterDef(
                    "golden_fox",
                    "Golden Fox",
                    "golden_fox",
                    "Shimmering sunlit fox crowned with a star crest and radiant aura.",
                    0,
                    3,
                    "#FACC15", "#CA8A04", "#FEFCE8", "#713F12", "#10B981", "#047857", "#FEF08A"
            ),
            new CharacterDef(
                    "blue_ninja",
                    "Blue Ninja",
                    "ninja",
                    "Swift cobalt shinobi with streaming headband ribbons and stealth dash.",
                    150,
                    0,
                    "#2563EB", "#1E3A8A", "#FDE68A", "#0F172A", "#EF4444", "#B91C1C", "#93C5FD"
            ),
            new CharacterDef(
                    "mini_robot",
                    "Mini Robot",
                    "robot",
                    "Cheerful alloy bot with a glowing visor, blinking antenna, and hover thrusters.",
                    0,
                    7,
                    "#94A3B8", "#475569", "#E2E8F0", "#1E293B", "#06B6D4", "#0E7490", "#67E8F9"
            ),
            new CharacterDef(
                    "panda",
                    "Panda",
                    "panda",
                    "Bouncy bamboo-loving panda with cute dark ear puffs and happy waddle.",
                    200,
                    0,
                    "#F8FAFC", "#1E293B", "#FFFFFF", "#0F172A", "#22C55E", "#15803D", "#475569"
            ),
            new CharacterDef(
                    "baby_dragon",
                    "Baby Dragon",
                    "dragon",
                    "Playful emerald dragon flapping tiny wings with a fiery tail spark.",
                    0,
                    14,
                    "#10B981", "#047857", "#FDE047", "#064E3B", "#F97316", "#C2410C", "#FBBF24"
            ),
            new CharacterDef(
                    "astronaut",
                    "Astronaut",
                    "astronaut",
                    "Brave space explorer with a bubble helmet and blazing jetpack thrusters.",
                    0,
                    21,
                    "#F8FAFC", "#CBD5E1", "#38BDF8", "#334155", "#F97316", "#EA580C", "#BAE6FD"
            ),
            new CharacterDef(
                    "ice_wizard",
                    "Ice Wizard",
                    "wizard",
                    "Mystic frost mage with a starry hat and orbiting crystal shards.",
                    0,
                    30,
                    "#0284C7", "#0369A1", "#E0F2FE", "#1E3A8A", "#38BDF8", "#7DD3FC", "#FFFFFF"
            ),
            new CharacterDef(
                    "fire_phoenix",
                    "Fire Phoenix",
                    "phoenix",
                    "Legendary solar bird soaring on blazing flame wings and golden embers.",
                    0,
                    45,
                    "#EF4444", "#B91C1C", "#FDE047", "#F59E0B", "#F97316", "#FACC15", "#FEF08A"
            )
    ));

    public static final List<WorldDef> WORLDS = Collections.unmodifiableList(Arrays.asList(
            new WorldDef(
                    WorldId.FOREST,
                    "Green Forest",
                    "Sunlit meadows, mossy stumps, and floating sky islands.",
                    0,
                    "Unlocked from the start",
                    "#38BDF8",
                    "#22C55E",
                    "#16A34A"
            ),
            new WorldDef(
                    WorldId.DESERT,
                    "Desert Dunes",
                    "Golden dunes, desert cacti, ruins, and soaring hawks.",
                    120,
                    "Unlock with 120 pts or reach 180 score in a run",
                    "#FB923C",
                    "#EAB308",
                    "#D97706"
            ),
            new WorldDef(
                    WorldId.SNOW,
                    "Snowy Peaks",
                    "Alpine glaciers, ice crystals, snowmen, and snowy owls.",
                    260,
                    "Unlock with 260 pts or collect 35 total coins",
                    "#7DD3FC",
                    "#E2E8F0",
                    "#0284C7"
            ),
            new WorldDef(
                    WorldId.NIGHT,
                    "Night Meadow",
                    "Starlit indigo skies, glowing lanterns, fireflies, and bats.",
                    420,
                    "Unlock with 420 pts or reach 450 score in a run",
                    "#1E1B4B",
                    "#115E59",
                    "#7C3AED"
            )
    ));

    public static final List<PowerUpDef> POWER_UPS = Collections.unmodifiableList(Arrays.asList(
            new PowerUpDef(
                    PowerUpKind.MAGNET,
                    "Coin Magnet",
                    "Pulls nearby coins straight to you for 9 seconds.",
                    9f,
                    55,
                    "#EC4899",
                    "#FCE7F3"
            ),
            new PowerUpDef(
                    PowerUpKind.DOUBLE_COINS,
                    "Double Coins",
                    "Doubles every coin from 1 pt to 2 pts for 10 seconds.",
                    10f,
                    65,
                    "#F59E0B",
                    "#FEF3C7"
            ),
            new PowerUpDef(
                    PowerUpKind.SHIELD,
                    "Bubble Shield",
                    "Absorbs one obstacle collision safely during your run.",
                    20f,
                    75,
                    "#0EA5E9",
                    "#E0F2FE"
            ),
            new PowerUpDef(
                    PowerUpKind.SPEED_BOOST,
                    "Turbo Boost",
                    "Blasts forward at high speed while smashing through obstacles for 5 seconds.",
                    5f,
                    85,
                    "#8B5CF6",
                    "#EDE9FE"
            )
    ));

    public static final MissionTemplate[][] MISSION_POOL = new MissionTemplate[][]{
            {
                    new MissionTemplate("coins_15", "Collect 15 coins", MissionMetric.COINS, 15, 40),
                    new MissionTemplate("coins_25", "Collect 25 coins", MissionMetric.COINS, 25, 60),
                    new MissionTemplate("coins_35", "Collect 35 coins", MissionMetric.COINS, 35, 80)
            },
            {
                    new MissionTemplate("survive_35", "Survive 35 seconds in one run", MissionMetric.SURVIVE_SECONDS, 35, 45),
                    new MissionTemplate("survive_55", "Survive 55 seconds in one run", MissionMetric.SURVIVE_SECONDS, 55, 70),
                    new MissionTemplate("score_220", "Reach 180 score in one run", MissionMetric.RUN_SCORE, 180, 65)
            },
            {
                    new MissionTemplate("avoid_18", "Avoid 18 obstacles", MissionMetric.AVOID_OBSTACLES, 18, 45),
                    new MissionTemplate("avoid_30", "Avoid 30 obstacles", MissionMetric.AVOID_OBSTACLES, 30, 70),
                    new MissionTemplate("double_jump_12", "Perform 12 double jumps", MissionMetric.DOUBLE_JUMPS, 12, 50)
            }
    };

    public static final List<AchievementDef> ACHIEVEMENTS = Collections.unmodifiableList(Arrays.asList(
            new AchievementDef("first_game", "First Adventure", "Complete your first run in Sunny Dash.", 35),
            new AchievementDef("coins_100", "Coin Collector", "Collect 100 total coins across all runs.", 80),
            new AchievementDef("high_score_400", "Meadow Champion", "Reach a high score of 400 or more.", 100),
            new AchievementDef("unlock_character", "New Friend", "Unlock your first new character in the shop.", 65),
            new AchievementDef("visit_all_worlds", "World Traveler", "Run in all four worlds: Forest, Desert, Snow, and Night.", 150),
            new AchievementDef("power_player", "Power Collector", "Use or pick up 8 power-ups.", 75)
    ));

    public static CharacterDef getCharacterDef(String id) {
        for (CharacterDef c : CHARACTERS) {
            if (c.id.equals(id)) return c;
        }
        return CHARACTERS.get(0);
    }

    public static WorldDef getWorldDef(WorldId id) {
        for (WorldDef w : WORLDS) {
            if (w.id == id) return w;
        }
        return WORLDS.get(0);
    }

    public static PowerUpDef getPowerUpDef(PowerUpKind kind) {
        for (PowerUpDef p : POWER_UPS) {
            if (p.kind == kind) return p;
        }
        return POWER_UPS.get(0);
    }

    public static AchievementDef getAchievementDef(String id) {
        for (AchievementDef a : ACHIEVEMENTS) {
            if (a.id.equals(id)) return a;
        }
        return null;
    }
}
