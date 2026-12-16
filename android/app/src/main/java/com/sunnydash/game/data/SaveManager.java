package com.sunnydash.game.data;

import android.content.Context;
import android.content.SharedPreferences;

import com.sunnydash.game.model.GameModels.AchievementDef;
import com.sunnydash.game.model.GameModels.CharacterDef;
import com.sunnydash.game.model.GameModels.DailyMissionState;
import com.sunnydash.game.model.GameModels.MissionMetric;
import com.sunnydash.game.model.GameModels.MissionTemplate;
import com.sunnydash.game.model.GameModels.PowerUpKind;
import com.sunnydash.game.model.GameModels.SaveData;
import com.sunnydash.game.model.GameModels.WorldId;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.DateFormat;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

public final class SaveManager {

    public static final long MS_PER_DAY = 86_400_000L;
    private static final String PREFS_NAME = "sunny_dash_prefs_v2";
    private static final String KEY_SAVE_JSON = "save_data_v2";

    private final SharedPreferences prefs;

    public SaveManager(Context context) {
        this.prefs = context.getApplicationContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
    }

    public static String getLocalDateKey(long timeMs) {
        SimpleDateFormat fmt = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
        return fmt.format(new Date(timeMs));
    }

    private static int hashDateKey(String dateKey) {
        long hash = 0;
        for (int i = 0; i < dateKey.length(); i++) {
            hash = ((hash * 31L) + dateKey.charAt(i)) & 0xFFFFFFFFL;
        }
        return (int) (hash & 0x7FFFFFFFL);
    }

    public static List<DailyMissionState> generateDailyMissions(String dateKey) {
        int seed = hashDateKey(dateKey);
        List<DailyMissionState> list = new ArrayList<>();
        for (int idx = 0; idx < GameCatalog.MISSION_POOL.length; idx++) {
            MissionTemplate[] slot = GameCatalog.MISSION_POOL[idx];
            MissionTemplate template = slot[(seed + idx * 7) % slot.length];
            list.add(new DailyMissionState(
                    dateKey + "_" + template.id,
                    template.title,
                    template.metric,
                    template.target,
                    0,
                    template.reward,
                    false
            ));
        }
        return list;
    }

    public SaveData createDefaultSaveData() {
        long now = System.currentTimeMillis();
        String today = getLocalDateKey(now);

        SaveData save = new SaveData();
        save.version = 2;
        save.firstLaunchTimestamp = now;
        save.playerName = "Explorer";
        save.selectedCharacter = "fox_classic";
        save.unlockedCharacters.add("fox_classic");
        save.selectedWorld = WorldId.FOREST;
        save.unlockedWorlds.add(WorldId.FOREST);
        save.visitedWorlds.add(WorldId.FOREST);
        for (PowerUpKind kind : PowerUpKind.values()) {
            save.powerUpInventory.put(kind, 0);
        }
        save.dailyMissionsDate = today;
        save.dailyMissions.addAll(generateDailyMissions(today));
        return save;
    }

    public SaveData loadSaveData() {
        SaveData defaults = createDefaultSaveData();
        String raw = prefs.getString(KEY_SAVE_JSON, null);
        if (raw == null || raw.trim().isEmpty()) {
            persistSaveData(defaults);
            return defaults;
        }

        try {
            JSONObject obj = new JSONObject(raw);
            SaveData save = new SaveData();
            save.version = 2;

            long storedFirstLaunch = obj.optLong("firstLaunchTimestamp", 0L);
            long now = System.currentTimeMillis();
            boolean hadValidLaunchTs = storedFirstLaunch > 0L;
            save.firstLaunchTimestamp = hadValidLaunchTs ? Math.min(storedFirstLaunch, now) : now;

            String name = obj.optString("playerName", "Explorer").trim();
            if (name.isEmpty()) name = "Explorer";
            if (name.length() > 18) name = name.substring(0, 18);
            save.playerName = name;

            save.pointsBalance = Math.max(0, obj.optInt("pointsBalance", 0));
            save.lifetimePoints = Math.max(0, obj.optInt("lifetimePoints", 0));
            save.highScore = Math.max(0, obj.optInt("highScore", 0));
            save.bestCoins = Math.max(0, obj.optInt("bestCoins", 0));
            save.totalCoins = Math.max(0, obj.optInt("totalCoins", 0));
            save.gamesPlayed = Math.max(0, obj.optInt("gamesPlayed", 0));
            save.totalObstaclesAvoided = Math.max(0, obj.optInt("totalObstaclesAvoided", 0));
            save.totalPowerUpsUsed = Math.max(0, obj.optInt("totalPowerUpsUsed", 0));
            save.completedMissionsTotal = Math.max(0, obj.optInt("completedMissionsTotal", 0));

            Set<String> validCharIds = new HashSet<>();
            for (CharacterDef c : GameCatalog.CHARACTERS) {
                validCharIds.add(c.id);
            }

            JSONArray charArr = obj.optJSONArray("unlockedCharacters");
            if (charArr != null) {
                for (int i = 0; i < charArr.length(); i++) {
                    String cid = charArr.optString(i, "");
                    if (validCharIds.contains(cid) && !save.unlockedCharacters.contains(cid)) {
                        save.unlockedCharacters.add(cid);
                    }
                }
            }
            if (!save.unlockedCharacters.contains("fox_classic")) {
                save.unlockedCharacters.add(0, "fox_classic");
            }

            String selChar = obj.optString("selectedCharacter", "fox_classic");
            save.selectedCharacter = save.unlockedCharacters.contains(selChar) ? selChar : "fox_classic";

            JSONArray worldArr = obj.optJSONArray("unlockedWorlds");
            if (worldArr != null) {
                for (int i = 0; i < worldArr.length(); i++) {
                    WorldId wid = WorldId.fromId(worldArr.optString(i, ""));
                    if (!save.unlockedWorlds.contains(wid)) {
                        save.unlockedWorlds.add(wid);
                    }
                }
            }
            if (!save.unlockedWorlds.contains(WorldId.FOREST)) {
                save.unlockedWorlds.add(0, WorldId.FOREST);
            }

            WorldId selWorld = WorldId.fromId(obj.optString("selectedWorld", "forest"));
            save.selectedWorld = save.unlockedWorlds.contains(selWorld) ? selWorld : WorldId.FOREST;

            JSONArray visitedArr = obj.optJSONArray("visitedWorlds");
            if (visitedArr != null) {
                for (int i = 0; i < visitedArr.length(); i++) {
                    WorldId wid = WorldId.fromId(visitedArr.optString(i, ""));
                    if (!save.visitedWorlds.contains(wid)) {
                        save.visitedWorlds.add(wid);
                    }
                }
            }
            if (!save.visitedWorlds.contains(save.selectedWorld)) {
                save.visitedWorlds.add(save.selectedWorld);
            }

            JSONObject invObj = obj.optJSONObject("powerUpInventory");
            for (PowerUpKind kind : PowerUpKind.values()) {
                int qty = invObj != null ? Math.max(0, invObj.optInt(kind.id, 0)) : 0;
                save.powerUpInventory.put(kind, qty);
            }

            JSONArray achArr = obj.optJSONArray("unlockedAchievements");
            if (achArr != null) {
                for (int i = 0; i < achArr.length(); i++) {
                    String aid = achArr.optString(i, "");
                    if (!aid.isEmpty()) {
                        save.unlockedAchievements.add(aid);
                    }
                }
            }

            String today = getLocalDateKey(now);
            String storedDate = obj.optString("dailyMissionsDate", today);
            JSONArray missionArr = obj.optJSONArray("dailyMissions");
            boolean validMissions = today.equals(storedDate) && missionArr != null && missionArr.length() == 3;

            if (validMissions) {
                save.dailyMissionsDate = today;
                for (int i = 0; i < missionArr.length(); i++) {
                    JSONObject mObj = missionArr.optJSONObject(i);
                    if (mObj == null) {
                        validMissions = false;
                        break;
                    }
                    save.dailyMissions.add(new DailyMissionState(
                            mObj.optString("id", ""),
                            mObj.optString("title", ""),
                            MissionMetric.fromId(mObj.optString("metric", "coins")),
                            Math.max(1, mObj.optInt("target", 10)),
                            Math.max(0, mObj.optInt("progress", 0)),
                            Math.max(0, mObj.optInt("reward", 40)),
                            mObj.optBoolean("completed", false)
                    ));
                }
            }

            if (!validMissions) {
                save.dailyMissionsDate = today;
                save.dailyMissions.clear();
                save.dailyMissions.addAll(generateDailyMissions(today));
            }

            if (!hadValidLaunchTs) {
                persistSaveData(save);
            }

            return save;
        } catch (Exception ignored) {
            persistSaveData(defaults);
            return defaults;
        }
    }

    public void persistSaveData(SaveData save) {
        try {
            JSONObject obj = new JSONObject();
            obj.put("version", save.version);
            obj.put("firstLaunchTimestamp", save.firstLaunchTimestamp);
            obj.put("playerName", save.playerName);
            obj.put("pointsBalance", save.pointsBalance);
            obj.put("lifetimePoints", save.lifetimePoints);
            obj.put("highScore", save.highScore);
            obj.put("bestCoins", save.bestCoins);
            obj.put("totalCoins", save.totalCoins);
            obj.put("gamesPlayed", save.gamesPlayed);
            obj.put("totalObstaclesAvoided", save.totalObstaclesAvoided);
            obj.put("totalPowerUpsUsed", save.totalPowerUpsUsed);
            obj.put("completedMissionsTotal", save.completedMissionsTotal);
            obj.put("selectedCharacter", save.selectedCharacter);

            JSONArray charArr = new JSONArray();
            for (String cid : save.unlockedCharacters) {
                charArr.put(cid);
            }
            obj.put("unlockedCharacters", charArr);

            obj.put("selectedWorld", save.selectedWorld.id);
            JSONArray worldArr = new JSONArray();
            for (WorldId wid : save.unlockedWorlds) {
                worldArr.put(wid.id);
            }
            obj.put("unlockedWorlds", worldArr);

            JSONArray visitedArr = new JSONArray();
            for (WorldId wid : save.visitedWorlds) {
                visitedArr.put(wid.id);
            }
            obj.put("visitedWorlds", visitedArr);

            JSONObject invObj = new JSONObject();
            for (PowerUpKind kind : PowerUpKind.values()) {
                Integer val = save.powerUpInventory.get(kind);
                invObj.put(kind.id, val != null ? val : 0);
            }
            obj.put("powerUpInventory", invObj);

            JSONArray achArr = new JSONArray();
            for (String aid : save.unlockedAchievements) {
                achArr.put(aid);
            }
            obj.put("unlockedAchievements", achArr);

            obj.put("dailyMissionsDate", save.dailyMissionsDate);
            JSONArray missionArr = new JSONArray();
            for (DailyMissionState m : save.dailyMissions) {
                JSONObject mObj = new JSONObject();
                mObj.put("id", m.id);
                mObj.put("title", m.title);
                mObj.put("metric", m.metric.id);
                mObj.put("target", m.target);
                mObj.put("progress", m.progress);
                mObj.put("reward", m.reward);
                mObj.put("completed", m.completed);
                missionArr.put(mObj);
            }
            obj.put("dailyMissions", missionArr);

            prefs.edit().putString(KEY_SAVE_JSON, obj.toString()).apply();
        } catch (Exception ignored) {
            // Safely ignore serialization failures
        }
    }

    public boolean refreshDailyMissionsIfNeeded(SaveData save) {
        String today = getLocalDateKey(System.currentTimeMillis());
        if (today.equals(save.dailyMissionsDate) && save.dailyMissions.size() == 3) {
            return false;
        }
        save.dailyMissionsDate = today;
        save.dailyMissions.clear();
        save.dailyMissions.addAll(generateDailyMissions(today));
        persistSaveData(save);
        return true;
    }

    public SaveData resetAllSaveData() {
        prefs.edit().remove(KEY_SAVE_JSON).apply();
        SaveData fresh = createDefaultSaveData();
        persistSaveData(fresh);
        return fresh;
    }

    public static long getCharacterUnlockTimestamp(long firstLaunchTimestamp, int unlockAfterDays) {
        return firstLaunchTimestamp + (long) unlockAfterDays * MS_PER_DAY;
    }

    public static String formatRemainingCountdown(long msRemaining) {
        long totalSeconds = Math.max(0L, msRemaining / 1000L);
        long days = totalSeconds / 86400L;
        long hours = (totalSeconds % 86400L) / 3600L;
        long minutes = (totalSeconds % 3600L) / 60L;
        long seconds = totalSeconds % 60L;
        return String.format(Locale.US, "%dd %02dh %02dm %02ds", days, hours, minutes, seconds);
    }

    public static String formatUnlockDate(long unlockAtMs) {
        DateFormat df = DateFormat.getDateInstance(DateFormat.MEDIUM, Locale.getDefault());
        return df.format(new Date(unlockAtMs));
    }

    public List<CharacterDef> applyTimeBasedUnlocks(SaveData save, long nowMs) {
        List<CharacterDef> unlockedNow = new ArrayList<>();
        for (CharacterDef charDef : GameCatalog.CHARACTERS) {
            if (charDef.isTimeLocked()) {
                long unlockAt = getCharacterUnlockTimestamp(save.firstLaunchTimestamp, charDef.unlockAfterDays);
                if (nowMs >= unlockAt && !save.unlockedCharacters.contains(charDef.id)) {
                    save.unlockedCharacters.add(charDef.id);
                    unlockedNow.add(charDef);
                }
            }
        }
        return unlockedNow;
    }

    public List<AchievementDef> evaluateAchievements(SaveData save) {
        List<AchievementDef> newlyUnlocked = new ArrayList<>();
        checkAchievement(save, "first_game", save.gamesPlayed >= 1, newlyUnlocked);
        checkAchievement(save, "coins_100", save.totalCoins >= 100, newlyUnlocked);
        checkAchievement(save, "high_score_400", save.highScore >= 400, newlyUnlocked);
        checkAchievement(save, "unlock_character", save.unlockedCharacters.size() > 1, newlyUnlocked);
        checkAchievement(save, "visit_all_worlds", save.visitedWorlds.size() >= 4, newlyUnlocked);
        checkAchievement(save, "power_player", save.totalPowerUpsUsed >= 8, newlyUnlocked);

        if (!newlyUnlocked.isEmpty()) {
            int bonus = 0;
            for (AchievementDef def : newlyUnlocked) {
                bonus += def.reward;
            }
            save.pointsBalance += bonus;
            save.lifetimePoints += bonus;
        }
        return newlyUnlocked;
    }

    private void checkAchievement(
            SaveData save,
            String id,
            boolean condition,
            List<AchievementDef> newlyUnlocked
    ) {
        if (condition && !save.unlockedAchievements.contains(id)) {
            save.unlockedAchievements.add(id);
            AchievementDef def = GameCatalog.getAchievementDef(id);
            if (def != null) {
                newlyUnlocked.add(def);
            }
        }
    }
}
