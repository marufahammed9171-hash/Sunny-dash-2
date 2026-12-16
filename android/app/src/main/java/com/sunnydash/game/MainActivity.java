package com.sunnydash.game;

import android.graphics.Color;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.HorizontalScrollView;
import android.widget.ImageButton;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.OnBackPressedCallback;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.sunnydash.game.audio.SoundManager;
import com.sunnydash.game.data.GameCatalog;
import com.sunnydash.game.data.SaveManager;
import com.sunnydash.game.engine.GameSurfaceView;
import com.sunnydash.game.engine.RunnerEngine;
import com.sunnydash.game.model.GameModels.AchievementDef;
import com.sunnydash.game.model.GameModels.CharacterDef;
import com.sunnydash.game.model.GameModels.DailyMissionState;
import com.sunnydash.game.model.GameModels.GameHUDState;
import com.sunnydash.game.model.GameModels.GameStatus;
import com.sunnydash.game.model.GameModels.MissionMetric;
import com.sunnydash.game.model.GameModels.PowerUpDef;
import com.sunnydash.game.model.GameModels.PowerUpKind;
import com.sunnydash.game.model.GameModels.RunSummary;
import com.sunnydash.game.model.GameModels.SaveData;
import com.sunnydash.game.model.GameModels.WeatherKind;
import com.sunnydash.game.model.GameModels.WorldDef;
import com.sunnydash.game.model.GameModels.WorldId;
import com.sunnydash.game.ui.CharacterPreviewView;
import com.sunnydash.game.ui.GameMenusController;
import com.sunnydash.game.ui.GameMenusController.MenuTab;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

public final class MainActivity extends AppCompatActivity implements
        RunnerEngine.EngineCallbacks,
        GameMenusController.MenuListener {

    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private final Set<String> notifiedTimeChars = new HashSet<>();

    private SaveManager saveManager;
    private SaveData saveData;
    private SoundManager soundManager;
    private RunnerEngine engine;
    private GameSurfaceView surfaceView;
    private GameMenusController menusController;

    private TextView tvHudScore;
    private TextView tvHudCoins;
    private TextView tvHudPoints;
    private TextView tvHudBest;
    private ImageView ivHudWeather;
    private TextView tvHudWeatherWorld;
    private LinearLayout activePowerUpsRow;

    private ImageButton btnPause;
    private ImageButton btnMusicToggle;
    private ImageButton btnSoundToggle;

    private LinearLayout toastBanner;
    private TextView tvToastTitle;
    private TextView tvToastSubtitle;

    private HorizontalScrollView quickPowerUpScroll;
    private LinearLayout quickPowerUpRow;

    private FrameLayout titleOverlay;
    private CharacterPreviewView titleCharPreview;
    private TextView tvTitleSubtitle;

    private FrameLayout pauseOverlay;
    private TextView tvPauseStats;

    private FrameLayout gameOverOverlay;
    private TextView tvNewBestBadge;
    private TextView tvOverScore;
    private TextView tvOverCoins;
    private TextView tvOverMeta;

    private int prevRunCoins = 0;
    private int prevRunObs = 0;
    private int prevRunDoubleJumps = 0;
    private int prevRunPowerUps = 0;
    private long lastBackPressMs = 0L;

    private final Runnable hideToastRunnable = new Runnable() {
        @Override
        public void run() {
            if (toastBanner != null) {
                toastBanner.setVisibility(View.GONE);
            }
        }
    };

    private final Runnable liveTickerRunnable = new Runnable() {
        @Override
        public void run() {
            long now = System.currentTimeMillis();
            evaluateTimeBasedUnlocks(now);
            if (menusController != null) {
                menusController.updateLiveCountdowns(now);
            }
            mainHandler.postDelayed(this, 1000L);
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        configureFullscreenMode();
        setContentView(R.layout.activity_main);

        saveManager = new SaveManager(this);
        saveData = saveManager.loadSaveData();
        soundManager = new SoundManager(this);

        bindViews();
        applySafeInsets();

        engine = new RunnerEngine(
                soundManager,
                this,
                saveData.highScore,
                saveData.bestCoins,
                saveData.selectedWorld,
                saveData.selectedCharacter
        );
        surfaceView.setEngine(engine);

        menusController = new GameMenusController(this, this);

        syncAudioIcons();
        refreshTitleHeader();
        evaluateTimeBasedUnlocks(System.currentTimeMillis());

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (menusController.isShowing()) {
                    menusController.dismiss();
                    return;
                }
                GameStatus status = engine.getStatus();
                if (status == GameStatus.PLAYING) {
                    engine.pause();
                    return;
                }
                if (status == GameStatus.PAUSED) {
                    engine.resumeFromPause();
                    return;
                }
                long now = System.currentTimeMillis();
                if (now - lastBackPressMs < 2000L) {
                    finish();
                } else {
                    lastBackPressMs = now;
                    Toast.makeText(MainActivity.this, R.string.press_back_exit, Toast.LENGTH_SHORT).show();
                }
            }
        });
    }

    private void configureFullscreenMode() {
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        hideSystemBars();
    }

    private void hideSystemBars() {
        WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (controller != null) {
            controller.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            controller.hide(WindowInsetsCompat.Type.systemBars());
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            hideSystemBars();
        }
    }

    private void applySafeInsets() {
        View topHud = findViewById(R.id.topHudContainer);
        ViewCompat.setOnApplyWindowInsetsListener(topHud, (v, insets) -> {
            int top = insets.getInsets(WindowInsetsCompat.Type.displayCutout() | WindowInsetsCompat.Type.statusBars()).top;
            int padSide = Math.round(12 * getResources().getDisplayMetrics().density);
            int padTop = Math.max(padSide, top + Math.round(6 * getResources().getDisplayMetrics().density));
            v.setPadding(padSide, padTop, padSide, Math.round(6 * getResources().getDisplayMetrics().density));
            return insets;
        });

        ViewCompat.setOnApplyWindowInsetsListener(quickPowerUpScroll, (v, insets) -> {
            int bot = insets.getInsets(WindowInsetsCompat.Type.navigationBars()).bottom;
            int padSide = Math.round(12 * getResources().getDisplayMetrics().density);
            v.setPadding(padSide, 0, padSide, Math.max(padSide, bot + padSide));
            return insets;
        });
    }

    private void bindViews() {
        surfaceView = findViewById(R.id.gameSurfaceView);
        tvHudScore = findViewById(R.id.tvHudScore);
        tvHudCoins = findViewById(R.id.tvHudCoins);
        tvHudPoints = findViewById(R.id.tvHudPoints);
        tvHudBest = findViewById(R.id.tvHudBest);
        ivHudWeather = findViewById(R.id.ivHudWeather);
        tvHudWeatherWorld = findViewById(R.id.tvHudWeatherWorld);
        activePowerUpsRow = findViewById(R.id.activePowerUpsRow);

        btnPause = findViewById(R.id.btnPause);
        btnMusicToggle = findViewById(R.id.btnMusicToggle);
        btnSoundToggle = findViewById(R.id.btnSoundToggle);

        toastBanner = findViewById(R.id.toastBanner);
        tvToastTitle = findViewById(R.id.tvToastTitle);
        tvToastSubtitle = findViewById(R.id.tvToastSubtitle);

        quickPowerUpScroll = findViewById(R.id.quickPowerUpScroll);
        quickPowerUpRow = findViewById(R.id.quickPowerUpRow);

        titleOverlay = findViewById(R.id.titleOverlay);
        titleCharPreview = findViewById(R.id.titleCharPreview);
        tvTitleSubtitle = findViewById(R.id.tvTitleSubtitle);

        pauseOverlay = findViewById(R.id.pauseOverlay);
        tvPauseStats = findViewById(R.id.tvPauseStats);

        gameOverOverlay = findViewById(R.id.gameOverOverlay);
        tvNewBestBadge = findViewById(R.id.tvNewBestBadge);
        tvOverScore = findViewById(R.id.tvOverScore);
        tvOverCoins = findViewById(R.id.tvOverCoins);
        tvOverMeta = findViewById(R.id.tvOverMeta);

        btnPause.setOnClickListener(v -> engine.togglePause());
        btnMusicToggle.setOnClickListener(v -> {
            soundManager.toggleMusic();
            syncAudioIcons();
        });
        btnSoundToggle.setOnClickListener(v -> {
            soundManager.toggleMute();
            syncAudioIcons();
        });

        findViewById(R.id.btnStartRun).setOnClickListener(v -> startNewRun());
        findViewById(R.id.btnOpenShop).setOnClickListener(v -> openHubMenu(MenuTab.SHOP));
        findViewById(R.id.btnOpenWorlds).setOnClickListener(v -> openHubMenu(MenuTab.WORLDS));
        findViewById(R.id.btnOpenMissions).setOnClickListener(v -> openHubMenu(MenuTab.MISSIONS));
        findViewById(R.id.btnOpenAchievements).setOnClickListener(v -> openHubMenu(MenuTab.ACHIEVEMENTS));
        findViewById(R.id.btnOpenProfile).setOnClickListener(v -> openHubMenu(MenuTab.PROFILE));

        findViewById(R.id.btnResumeRun).setOnClickListener(v -> engine.resumeFromPause());
        findViewById(R.id.btnPauseRestart).setOnClickListener(v -> startNewRun());
        findViewById(R.id.btnPauseHome).setOnClickListener(v -> engine.returnToTitle());

        findViewById(R.id.btnPlayAgain).setOnClickListener(v -> startNewRun());
        findViewById(R.id.btnOverShop).setOnClickListener(v -> openHubMenu(MenuTab.SHOP));
        findViewById(R.id.btnOverHome).setOnClickListener(v -> engine.returnToTitle());
    }

    private void syncAudioIcons() {
        btnMusicToggle.setImageResource(soundManager.isMusicEnabled() ? R.drawable.ic_music_on : R.drawable.ic_music_off);
        btnSoundToggle.setImageResource(soundManager.isMuted() ? R.drawable.ic_sound_off : R.drawable.ic_sound_on);
    }

    private void refreshTitleHeader() {
        CharacterDef charDef = GameCatalog.getCharacterDef(saveData.selectedCharacter);
        WorldDef worldDef = GameCatalog.getWorldDef(saveData.selectedWorld);
        titleCharPreview.setCharacter(charDef.id, false);
        tvTitleSubtitle.setText("Running as " + charDef.name + " in " + worldDef.name);
        tvHudPoints.setText(String.format(Locale.US, "%,d", saveData.pointsBalance));
        tvHudBest.setText(String.format(Locale.US, "%,d", saveData.highScore));
    }

    private void openHubMenu(MenuTab tab) {
        soundManager.unlock();
        soundManager.playTick();
        menusController.open(tab);
    }

    private void startNewRun() {
        menusController.dismiss();
        prevRunCoins = 0;
        prevRunObs = 0;
        prevRunDoubleJumps = 0;
        prevRunPowerUps = 0;

        if (!saveData.visitedWorlds.contains(saveData.selectedWorld)) {
            saveData.visitedWorlds.add(saveData.selectedWorld);
        }
        List<AchievementDef> achUnlocked = saveManager.evaluateAchievements(saveData);
        saveManager.persistSaveData(saveData);
        notifyAchievements(achUnlocked);

        engine.startNewRun();
    }

    private void evaluateTimeBasedUnlocks(long nowMs) {
        List<CharacterDef> unlockedNow = saveManager.applyTimeBasedUnlocks(saveData, nowMs);
        if (unlockedNow.isEmpty()) return;

        List<AchievementDef> achUnlocked = saveManager.evaluateAchievements(saveData);
        saveManager.persistSaveData(saveData);
        soundManager.playAchievement();

        for (CharacterDef c : unlockedNow) {
            if (notifiedTimeChars.add(c.id)) {
                showToastBanner("Character Unlocked: " + c.name + "!", "Time-lock complete — ready in Shop!");
            }
        }
        notifyAchievements(achUnlocked);
        menusController.refreshIfShowing();
        refreshTitleHeader();
    }

    private void notifyAchievements(List<AchievementDef> list) {
        if (list == null || list.isEmpty()) return;
        soundManager.playAchievement();
        for (AchievementDef def : list) {
            showToastBanner("Achievement: " + def.title, "+" + def.reward + " pts bonus!");
        }
    }

    private void showToastBanner(String title, String subtitle) {
        mainHandler.removeCallbacks(hideToastRunnable);
        tvToastTitle.setText(title);
        tvToastSubtitle.setText(subtitle != null ? subtitle : "");
        tvToastSubtitle.setVisibility(subtitle != null && !subtitle.isEmpty() ? View.VISIBLE : View.GONE);
        toastBanner.setVisibility(View.VISIBLE);
        mainHandler.postDelayed(hideToastRunnable, 3600L);
    }

    @Override
    protected void onResume() {
        super.onResume();
        hideSystemBars();
        saveManager.refreshDailyMissionsIfNeeded(saveData);
        evaluateTimeBasedUnlocks(System.currentTimeMillis());
        surfaceView.resumeLoop();
        soundManager.onAppResume();
        mainHandler.removeCallbacks(liveTickerRunnable);
        mainHandler.post(liveTickerRunnable);
    }

    @Override
    protected void onPause() {
        mainHandler.removeCallbacks(liveTickerRunnable);
        if (engine != null && engine.getStatus() == GameStatus.PLAYING) {
            engine.pause();
        }
        soundManager.onAppPause();
        surfaceView.pauseLoop();
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        mainHandler.removeCallbacksAndMessages(null);
        menusController.dismiss();
        soundManager.dispose();
        super.onDestroy();
    }

    // --- EngineCallbacks ---

    @Override
    public void onHUDChange(GameHUDState hud) {
        mainHandler.post(() -> applyHudToViews(hud));
    }

    @Override
    public void onLiveStats(int coins, int obstaclesAvoided, int doubleJumps, int powerUpsCollected, int elapsedSeconds, int score) {
        mainHandler.post(() -> {
            int dCoins = Math.max(0, coins - prevRunCoins);
            int dObs = Math.max(0, obstaclesAvoided - prevRunObs);
            int dDj = Math.max(0, doubleJumps - prevRunDoubleJumps);
            int dPow = Math.max(0, powerUpsCollected - prevRunPowerUps);
            prevRunCoins = coins;
            prevRunObs = obstaclesAvoided;
            prevRunDoubleJumps = doubleJumps;
            prevRunPowerUps = powerUpsCollected;

            saveManager.refreshDailyMissionsIfNeeded(saveData);
            List<DailyMissionState> completedNow = new ArrayList<>();
            int bonus = 0;

            for (DailyMissionState m : saveData.dailyMissions) {
                if (m.completed) continue;
                int nextProg = m.progress;
                if (m.metric == MissionMetric.COINS) nextProg += dCoins;
                else if (m.metric == MissionMetric.AVOID_OBSTACLES) nextProg += dObs;
                else if (m.metric == MissionMetric.DOUBLE_JUMPS) nextProg += dDj;
                else if (m.metric == MissionMetric.COLLECT_POWERUPS) nextProg += dPow;
                else if (m.metric == MissionMetric.SURVIVE_SECONDS) nextProg = Math.max(nextProg, elapsedSeconds);
                else if (m.metric == MissionMetric.RUN_SCORE) nextProg = Math.max(nextProg, score);

                if (nextProg >= m.target) {
                    m.progress = m.target;
                    m.completed = true;
                    bonus += m.reward;
                    saveData.completedMissionsTotal += 1;
                    completedNow.add(m);
                } else {
                    m.progress = nextProg;
                }
            }

            saveData.totalObstaclesAvoided += dObs;
            saveData.totalPowerUpsUsed += dPow;
            saveData.pointsBalance += bonus;
            saveData.lifetimePoints += bonus;

            List<AchievementDef> achUnlocked = saveManager.evaluateAchievements(saveData);
            saveManager.persistSaveData(saveData);

            if (!completedNow.isEmpty()) {
                soundManager.playAchievement();
                for (DailyMissionState m : completedNow) {
                    showToastBanner("Mission Complete: " + m.title, "+" + m.reward + " pts added!");
                }
            }
            notifyAchievements(achUnlocked);
            tvHudPoints.setText(String.format(Locale.US, "%,d", saveData.pointsBalance));
        });
    }

    @Override
    public void onRunComplete(RunSummary summary) {
        mainHandler.post(() -> {
            saveManager.refreshDailyMissionsIfNeeded(saveData);
            saveData.gamesPlayed += 1;
            saveData.totalCoins += summary.coins;
            saveData.highScore = Math.max(saveData.highScore, summary.score);
            saveData.bestCoins = Math.max(saveData.bestCoins, summary.coins);
            saveData.pointsBalance += summary.pointsEarned;
            saveData.lifetimePoints += summary.pointsEarned;

            if (!saveData.visitedWorlds.contains(saveData.selectedWorld)) {
                saveData.visitedWorlds.add(saveData.selectedWorld);
            }

            List<WorldId> newWorlds = new ArrayList<>();
            if (!saveData.unlockedWorlds.contains(WorldId.DESERT) && summary.score >= 180) {
                saveData.unlockedWorlds.add(WorldId.DESERT);
                newWorlds.add(WorldId.DESERT);
            }
            if (!saveData.unlockedWorlds.contains(WorldId.SNOW) && saveData.totalCoins >= 35) {
                saveData.unlockedWorlds.add(WorldId.SNOW);
                newWorlds.add(WorldId.SNOW);
            }
            if (!saveData.unlockedWorlds.contains(WorldId.NIGHT) && summary.score >= 450) {
                saveData.unlockedWorlds.add(WorldId.NIGHT);
                newWorlds.add(WorldId.NIGHT);
            }

            List<AchievementDef> achUnlocked = saveManager.evaluateAchievements(saveData);
            saveManager.persistSaveData(saveData);

            if (!newWorlds.isEmpty()) {
                soundManager.playAchievement();
                for (WorldId wid : newWorlds) {
                    WorldDef wd = GameCatalog.getWorldDef(wid);
                    showToastBanner("World Unlocked: " + wd.name + "!", "Open Worlds to play it");
                }
            }
            notifyAchievements(achUnlocked);

            tvNewBestBadge.setVisibility(summary.isNewBest ? View.VISIBLE : View.GONE);
            tvOverScore.setText(String.format(Locale.US, "%,d", summary.score));
            tvOverCoins.setText(String.valueOf(summary.coins));
            tvOverMeta.setText(String.format(
                    Locale.US,
                    "Distance %dm · Best %,d · Total %,d pts",
                    summary.distance,
                    saveData.highScore,
                    saveData.pointsBalance
            ));
            refreshTitleHeader();
        });
    }

    private void applyHudToViews(GameHUDState hud) {
        tvHudScore.setText(String.format(Locale.US, "%,d", hud.score));
        tvHudCoins.setText(String.valueOf(hud.coins));
        tvHudPoints.setText(String.format(Locale.US, "%,d", saveData.pointsBalance));
        tvHudBest.setText(String.format(Locale.US, "%,d", Math.max(hud.highScore, saveData.highScore)));

        WorldDef worldDef = GameCatalog.getWorldDef(hud.world);
        tvHudWeatherWorld.setText(hud.weather.label + " · " + worldDef.name);
        ivHudWeather.setImageResource(getWeatherDrawable(hud.weather));

        boolean isPlaying = hud.status == GameStatus.PLAYING;
        boolean isPaused = hud.status == GameStatus.PAUSED;

        btnPause.setVisibility((isPlaying || isPaused) ? View.VISIBLE : View.GONE);
        btnPause.setImageResource(isPaused ? R.drawable.ic_play : R.drawable.ic_pause);

        titleOverlay.setVisibility(hud.status == GameStatus.TITLE_MENU ? View.VISIBLE : View.GONE);
        pauseOverlay.setVisibility(isPaused ? View.VISIBLE : View.GONE);
        gameOverOverlay.setVisibility(hud.status == GameStatus.GAME_OVER ? View.VISIBLE : View.GONE);

        if (isPaused) {
            tvPauseStats.setText(String.format(Locale.US, "Score %,d · Coins %d", hud.score, hud.coins));
        }

        renderActivePowerUpsRow(hud);
        renderQuickInventoryBar(hud);
    }

    private static int getWeatherDrawable(WeatherKind weather) {
        switch (weather) {
            case CLOUDY:
                return R.drawable.ic_weather_cloudy;
            case RAINY:
                return R.drawable.ic_weather_rainy;
            case SNOWY:
                return R.drawable.ic_weather_snowy;
            default:
                return R.drawable.ic_weather_sunny;
        }
    }

    private void renderActivePowerUpsRow(GameHUDState hud) {
        activePowerUpsRow.removeAllViews();
        if (hud.status != GameStatus.PLAYING) return;

        addActivePowerUpBadge(PowerUpKind.MAGNET, hud.magnetRemaining);
        addActivePowerUpBadge(PowerUpKind.DOUBLE_COINS, hud.doubleCoinsRemaining);
        addActivePowerUpBadge(PowerUpKind.SHIELD, hud.shieldRemaining);
        addActivePowerUpBadge(PowerUpKind.SPEED_BOOST, hud.speedBoostRemaining);
    }

    private void addActivePowerUpBadge(PowerUpKind kind, float remaining) {
        if (remaining <= 0f) return;
        PowerUpDef def = GameCatalog.getPowerUpDef(kind);
        TextView tv = new TextView(this);
        String suffix = kind == PowerUpKind.SHIELD ? "Ready" : ((int) Math.ceil(remaining) + "s");
        tv.setText(def.name + " " + suffix);
        tv.setTextSize(10.5f);
        tv.setTextColor(def.color);
        tv.setTypeface(null, android.graphics.Typeface.BOLD);
        tv.setBackgroundResource(R.drawable.bg_card_rounded);
        int padH = Math.round(8 * getResources().getDisplayMetrics().density);
        int padV = Math.round(4 * getResources().getDisplayMetrics().density);
        tv.setPadding(padH, padV, padH, padV);

        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT,
                ViewGroup.LayoutParams.WRAP_CONTENT
        );
        lp.setMargins(Math.round(4 * getResources().getDisplayMetrics().density), 0, 0, 0);
        tv.setLayoutParams(lp);
        activePowerUpsRow.addView(tv);
    }

    private void renderQuickInventoryBar(GameHUDState hud) {
        if (hud.status != GameStatus.PLAYING) {
            quickPowerUpScroll.setVisibility(View.GONE);
            return;
        }

        quickPowerUpRow.removeAllViews();
        int added = 0;
        for (PowerUpKind kind : PowerUpKind.values()) {
            Integer qtyObj = saveData.powerUpInventory.get(kind);
            int qty = qtyObj != null ? qtyObj : 0;
            if (qty <= 0) continue;

            PowerUpDef def = GameCatalog.getPowerUpDef(kind);
            boolean active = isPowerUpActive(hud, kind);
            Button btn = new Button(this);
            btn.setText(def.name + " (x" + qty + ")");
            btn.setAllCaps(false);
            btn.setTextSize(12f);
            btn.setTypeface(null, android.graphics.Typeface.BOLD);
            btn.setBackgroundResource(R.drawable.bg_card_rounded);
            btn.setTextColor(active ? Color.parseColor("#059669") : def.color);
            btn.setEnabled(!active);
            btn.setAlpha(active ? 0.65f : 1f);

            int padH = Math.round(12 * getResources().getDisplayMetrics().density);
            btn.setPadding(padH, 0, padH, 0);
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.WRAP_CONTENT,
                    Math.round(42 * getResources().getDisplayMetrics().density)
            );
            lp.setMargins(0, 0, Math.round(8 * getResources().getDisplayMetrics().density), 0);
            btn.setLayoutParams(lp);
            btn.setOnClickListener(v -> useInventoryPowerUp(kind));
            quickPowerUpRow.addView(btn);
            added++;
        }

        quickPowerUpScroll.setVisibility(added > 0 ? View.VISIBLE : View.GONE);
    }

    private static boolean isPowerUpActive(GameHUDState hud, PowerUpKind kind) {
        switch (kind) {
            case MAGNET:
                return hud.magnetRemaining > 0f;
            case DOUBLE_COINS:
                return hud.doubleCoinsRemaining > 0f;
            case SHIELD:
                return hud.shieldRemaining > 0f;
            case SPEED_BOOST:
                return hud.speedBoostRemaining > 0f;
            default:
                return false;
        }
    }

    private void useInventoryPowerUp(PowerUpKind kind) {
        if (engine.getStatus() != GameStatus.PLAYING) return;
        Integer curObj = saveData.powerUpInventory.get(kind);
        int cur = curObj != null ? curObj : 0;
        if (cur <= 0) return;

        saveData.powerUpInventory.put(kind, cur - 1);
        saveManager.persistSaveData(saveData);
        engine.activatePowerUp(kind, false);
    }

    // --- GameMenusController.MenuListener ---

    @Override
    public SaveData getSaveData() {
        return saveData;
    }

    @Override
    public void onBuyOrSelectCharacter(String charId) {
        soundManager.unlock();
        CharacterDef def = GameCatalog.getCharacterDef(charId);

        if (saveData.unlockedCharacters.contains(charId)) {
            soundManager.playTick();
            saveData.selectedCharacter = charId;
            saveManager.persistSaveData(saveData);
        } else if (!def.isTimeLocked() && def.price > 0 && saveData.pointsBalance >= def.price) {
            soundManager.playPurchase();
            saveData.pointsBalance = Math.max(0, saveData.pointsBalance - def.price);
            saveData.unlockedCharacters.add(charId);
            saveData.selectedCharacter = charId;
            List<AchievementDef> achUnlocked = saveManager.evaluateAchievements(saveData);
            saveManager.persistSaveData(saveData);
            notifyAchievements(achUnlocked);
        }

        engine.syncProfileSelection(saveData.highScore, saveData.bestCoins, saveData.selectedWorld, saveData.selectedCharacter);
        refreshTitleHeader();
        menusController.refreshIfShowing();
    }

    @Override
    public void onBuyPowerUp(PowerUpKind kind) {
        soundManager.unlock();
        PowerUpDef def = GameCatalog.getPowerUpDef(kind);
        if (def.price <= 0 || saveData.pointsBalance < def.price) return;

        soundManager.playPurchase();
        saveData.pointsBalance = Math.max(0, saveData.pointsBalance - def.price);
        Integer curObj = saveData.powerUpInventory.get(kind);
        saveData.powerUpInventory.put(kind, (curObj != null ? curObj : 0) + 1);
        saveManager.persistSaveData(saveData);

        refreshTitleHeader();
        menusController.refreshIfShowing();
    }

    @Override
    public void onBuyOrSelectWorld(WorldId worldId) {
        soundManager.unlock();
        WorldDef def = GameCatalog.getWorldDef(worldId);

        if (saveData.unlockedWorlds.contains(worldId)) {
            soundManager.playTick();
            saveData.selectedWorld = worldId;
            if (!saveData.visitedWorlds.contains(worldId)) {
                saveData.visitedWorlds.add(worldId);
            }
            List<AchievementDef> achUnlocked = saveManager.evaluateAchievements(saveData);
            saveManager.persistSaveData(saveData);
            notifyAchievements(achUnlocked);
        } else if (def.price > 0 && saveData.pointsBalance >= def.price) {
            soundManager.playPurchase();
            saveData.pointsBalance = Math.max(0, saveData.pointsBalance - def.price);
            saveData.unlockedWorlds.add(worldId);
            saveData.selectedWorld = worldId;
            if (!saveData.visitedWorlds.contains(worldId)) {
                saveData.visitedWorlds.add(worldId);
            }
            List<AchievementDef> achUnlocked = saveManager.evaluateAchievements(saveData);
            saveManager.persistSaveData(saveData);
            notifyAchievements(achUnlocked);
        }

        engine.syncProfileSelection(saveData.highScore, saveData.bestCoins, saveData.selectedWorld, saveData.selectedCharacter);
        refreshTitleHeader();
        menusController.refreshIfShowing();
    }

    @Override
    public void onUpdatePlayerName(String name) {
        String trimmed = name != null ? name.trim() : "";
        if (trimmed.isEmpty()) trimmed = "Explorer";
        if (trimmed.length() > 18) trimmed = trimmed.substring(0, 18);
        saveData.playerName = trimmed;
        saveManager.persistSaveData(saveData);
        soundManager.playTick();
        showToastBanner("Profile Saved", "Welcome back, " + trimmed + "!");
        menusController.refreshIfShowing();
    }

    @Override
    public void onResetAllData() {
        saveData = saveManager.resetAllSaveData();
        notifiedTimeChars.clear();
        soundManager.playTick();
        engine.syncProfileSelection(saveData.highScore, saveData.bestCoins, saveData.selectedWorld, saveData.selectedCharacter);
        refreshTitleHeader();
        menusController.refreshIfShowing();
        showToastBanner("Progress Reset", "All saved data has been cleared.");
    }

    @Override
    public void onMenuClosed() {
        hideSystemBars();
        refreshTitleHeader();
    }
}
