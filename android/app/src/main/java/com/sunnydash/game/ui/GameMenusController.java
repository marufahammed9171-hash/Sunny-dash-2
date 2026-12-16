package com.sunnydash.game.ui;

import android.app.Dialog;
import android.content.Context;
import android.graphics.Color;
import android.text.InputFilter;
import android.view.LayoutInflater;
import android.view.View;
import android.view.Window;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.TextView;

import com.sunnydash.game.R;
import com.sunnydash.game.data.GameCatalog;
import com.sunnydash.game.data.SaveManager;
import com.sunnydash.game.model.GameModels.AchievementDef;
import com.sunnydash.game.model.GameModels.CharacterDef;
import com.sunnydash.game.model.GameModels.DailyMissionState;
import com.sunnydash.game.model.GameModels.PowerUpDef;
import com.sunnydash.game.model.GameModels.PowerUpKind;
import com.sunnydash.game.model.GameModels.SaveData;
import com.sunnydash.game.model.GameModels.WorldDef;
import com.sunnydash.game.model.GameModels.WorldId;

import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

public final class GameMenusController {

    public enum MenuTab {
        SHOP,
        WORLDS,
        MISSIONS,
        ACHIEVEMENTS,
        PROFILE
    }

    public interface MenuListener {
        SaveData getSaveData();
        void onBuyOrSelectCharacter(String charId);
        void onBuyPowerUp(PowerUpKind kind);
        void onBuyOrSelectWorld(WorldId worldId);
        void onUpdatePlayerName(String name);
        void onResetAllData();
        void onMenuClosed();
    }

    private final Context context;
    private final MenuListener listener;
    private final LayoutInflater inflater;

    private Dialog dialog;
    private MenuTab currentTab = MenuTab.SHOP;
    private boolean confirmResetArmed = false;

    private TextView tvHubTitle;
    private TextView tvHubPointsBadge;
    private Button tabShop;
    private Button tabWorlds;
    private Button tabMissions;
    private Button tabAchievements;
    private Button tabProfile;
    private ScrollView hubScrollView;
    private LinearLayout hubContentContainer;

    private final Map<String, TextView> liveCountdownViews = new HashMap<>();

    public GameMenusController(Context context, MenuListener listener) {
        this.context = context;
        this.listener = listener;
        this.inflater = LayoutInflater.from(context);
    }

    public boolean isShowing() {
        return dialog != null && dialog.isShowing();
    }

    public void dismiss() {
        if (dialog != null && dialog.isShowing()) {
            dialog.dismiss();
        }
    }

    public void open(MenuTab tab) {
        this.currentTab = tab;
        this.confirmResetArmed = false;

        if (dialog == null) {
            dialog = new Dialog(context, R.style.Theme_SunnyDash);
            dialog.requestWindowFeature(Window.FEATURE_NO_TITLE);
            dialog.setContentView(R.layout.dialog_hub_menu);
            dialog.setOnDismissListener(d -> {
                liveCountdownViews.clear();
                listener.onMenuClosed();
            });

            tvHubTitle = dialog.findViewById(R.id.tvHubTitle);
            tvHubPointsBadge = dialog.findViewById(R.id.tvHubPointsBadge);
            hubScrollView = dialog.findViewById(R.id.hubScrollView);
            hubContentContainer = dialog.findViewById(R.id.hubContentContainer);

            Button btnClose = dialog.findViewById(R.id.btnHubClose);
            btnClose.setOnClickListener(v -> dismiss());

            tabShop = dialog.findViewById(R.id.tabShop);
            tabWorlds = dialog.findViewById(R.id.tabWorlds);
            tabMissions = dialog.findViewById(R.id.tabMissions);
            tabAchievements = dialog.findViewById(R.id.tabAchievements);
            tabProfile = dialog.findViewById(R.id.tabProfile);

            tabShop.setOnClickListener(v -> switchTab(MenuTab.SHOP));
            tabWorlds.setOnClickListener(v -> switchTab(MenuTab.WORLDS));
            tabMissions.setOnClickListener(v -> switchTab(MenuTab.MISSIONS));
            tabAchievements.setOnClickListener(v -> switchTab(MenuTab.ACHIEVEMENTS));
            tabProfile.setOnClickListener(v -> switchTab(MenuTab.PROFILE));
        }

        renderCurrentTab();
        if (!dialog.isShowing()) {
            dialog.show();
        }
    }

    public void refreshIfShowing() {
        if (isShowing()) {
            renderCurrentTab();
        }
    }

    public void updateLiveCountdowns(long nowMs) {
        if (!isShowing() || currentTab != MenuTab.SHOP || liveCountdownViews.isEmpty()) return;
        SaveData save = listener.getSaveData();
        boolean needsFullRefresh = false;

        for (Map.Entry<String, TextView> entry : liveCountdownViews.entrySet()) {
            CharacterDef def = GameCatalog.getCharacterDef(entry.getKey());
            if (!def.isTimeLocked()) continue;
            long unlockAt = SaveManager.getCharacterUnlockTimestamp(save.firstLaunchTimestamp, def.unlockAfterDays);
            long remaining = unlockAt - nowMs;
            if (remaining <= 0L) {
                needsFullRefresh = true;
            } else {
                String dateStr = SaveManager.formatUnlockDate(unlockAt);
                entry.getValue().setText("Unlocks " + dateStr + " · " + SaveManager.formatRemainingCountdown(remaining));
            }
        }

        if (needsFullRefresh) {
            renderCurrentTab();
        }
    }

    private void switchTab(MenuTab next) {
        if (currentTab == next) return;
        currentTab = next;
        confirmResetArmed = false;
        renderCurrentTab();
        if (hubScrollView != null) {
            hubScrollView.scrollTo(0, 0);
        }
    }

    private void renderCurrentTab() {
        if (dialog == null) return;
        SaveData save = listener.getSaveData();
        tvHubPointsBadge.setText(String.format(Locale.US, "%,d pts", save.pointsBalance));

        styleTabButton(tabShop, currentTab == MenuTab.SHOP);
        styleTabButton(tabWorlds, currentTab == MenuTab.WORLDS);
        styleTabButton(tabMissions, currentTab == MenuTab.MISSIONS);
        styleTabButton(tabAchievements, currentTab == MenuTab.ACHIEVEMENTS);
        styleTabButton(tabProfile, currentTab == MenuTab.PROFILE);

        liveCountdownViews.clear();
        hubContentContainer.removeAllViews();

        switch (currentTab) {
            case SHOP:
                tvHubTitle.setText(R.string.shop_title);
                renderShopTab(save);
                break;
            case WORLDS:
                tvHubTitle.setText(R.string.worlds_title);
                renderWorldsTab(save);
                break;
            case MISSIONS:
                tvHubTitle.setText(R.string.missions_title);
                renderMissionsTab(save);
                break;
            case ACHIEVEMENTS:
                tvHubTitle.setText(R.string.achievements_title);
                renderAchievementsTab(save);
                break;
            case PROFILE:
                tvHubTitle.setText(R.string.profile_title);
                renderProfileTab(save);
                break;
        }
    }

    private void styleTabButton(Button btn, boolean active) {
        if (active) {
            btn.setBackgroundResource(R.drawable.bg_primary_cta);
            btn.setTextColor(Color.WHITE);
        } else {
            btn.setBackgroundResource(R.drawable.bg_secondary_btn);
            btn.setTextColor(Color.parseColor("#0F172A"));
        }
    }

    private void addSectionHeader(String title) {
        TextView tv = new TextView(context);
        tv.setText(title);
        tv.setTextSize(14f);
        tv.setTextColor(Color.parseColor("#334155"));
        tv.setTypeface(null, android.graphics.Typeface.BOLD);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
        );
        lp.setMargins(4, 8, 4, 10);
        tv.setLayoutParams(lp);
        hubContentContainer.addView(tv);
    }

    private void renderShopTab(SaveData save) {
        addSectionHeader("Characters (14 Heroes · Point & Time Unlocks)");
        long nowMs = System.currentTimeMillis();

        for (CharacterDef c : GameCatalog.CHARACTERS) {
            View card = inflater.inflate(R.layout.item_character_card, hubContentContainer, false);
            CharacterPreviewView preview = card.findViewById(R.id.charCardPreview);
            TextView tvName = card.findViewById(R.id.tvCharName);
            ImageView ivLock = card.findViewById(R.id.ivCharLock);
            TextView tvDesc = card.findViewById(R.id.tvCharDesc);
            TextView tvTimeLock = card.findViewById(R.id.tvCharTimeLock);
            Button btnAction = card.findViewById(R.id.btnCharAction);

            boolean isUnlocked = save.unlockedCharacters.contains(c.id);
            boolean isSelected = c.id.equals(save.selectedCharacter);

            preview.setCharacter(c.id, !isUnlocked);
            tvName.setText(c.name);
            tvDesc.setText(c.description);

            if (isSelected) {
                ivLock.setVisibility(View.GONE);
                tvTimeLock.setVisibility(View.GONE);
                btnAction.setText("Selected");
                btnAction.setEnabled(false);
                btnAction.setBackgroundResource(R.drawable.bg_primary_cta);
                btnAction.setTextColor(Color.WHITE);
            } else if (isUnlocked) {
                ivLock.setVisibility(View.GONE);
                if (c.isTimeLocked()) {
                    tvTimeLock.setVisibility(View.VISIBLE);
                    tvTimeLock.setTextColor(Color.parseColor("#059669"));
                    tvTimeLock.setText("Unlocked automatically (" + c.unlockAfterDays + "-day milestone)");
                } else {
                    tvTimeLock.setVisibility(View.GONE);
                }
                btnAction.setText("Select");
                btnAction.setEnabled(true);
                btnAction.setBackgroundResource(R.drawable.bg_secondary_btn);
                btnAction.setTextColor(Color.parseColor("#0F172A"));
                btnAction.setOnClickListener(v -> listener.onBuyOrSelectCharacter(c.id));
            } else if (c.isTimeLocked()) {
                ivLock.setVisibility(View.VISIBLE);
                long unlockAt = SaveManager.getCharacterUnlockTimestamp(save.firstLaunchTimestamp, c.unlockAfterDays);
                long remaining = Math.max(0L, unlockAt - nowMs);
                tvTimeLock.setVisibility(View.VISIBLE);
                tvTimeLock.setTextColor(Color.parseColor("#EA580C"));
                tvTimeLock.setText("Unlocks " + SaveManager.formatUnlockDate(unlockAt) + " · " + SaveManager.formatRemainingCountdown(remaining));
                liveCountdownViews.put(c.id, tvTimeLock);

                btnAction.setText(c.unlockAfterDays + "d Free");
                btnAction.setEnabled(false);
                btnAction.setBackgroundResource(R.drawable.bg_pill_badge);
                btnAction.setTextColor(Color.parseColor("#64748B"));
            } else {
                ivLock.setVisibility(View.VISIBLE);
                tvTimeLock.setVisibility(View.GONE);
                boolean canAfford = save.pointsBalance >= c.price;
                btnAction.setText(c.price + " pts");
                btnAction.setEnabled(canAfford);
                if (canAfford) {
                    btnAction.setBackgroundResource(R.drawable.bg_primary_cta);
                    btnAction.setTextColor(Color.WHITE);
                } else {
                    btnAction.setBackgroundResource(R.drawable.bg_pill_badge);
                    btnAction.setTextColor(Color.parseColor("#94A3B8"));
                }
                btnAction.setOnClickListener(v -> listener.onBuyOrSelectCharacter(c.id));
            }

            hubContentContainer.addView(card);
        }

        addSectionHeader("Adventure Power-Ups (Tap During Runs to Activate)");
        for (PowerUpDef pu : GameCatalog.POWER_UPS) {
            View card = inflater.inflate(R.layout.item_powerup_card, hubContentContainer, false);
            TextView tvBadge = card.findViewById(R.id.tvPowerUpBadge);
            TextView tvName = card.findViewById(R.id.tvPowerUpName);
            TextView tvDesc = card.findViewById(R.id.tvPowerUpDesc);
            TextView tvOwned = card.findViewById(R.id.tvPowerUpOwned);
            Button btnBuy = card.findViewById(R.id.btnPowerUpBuy);

            tvBadge.setText(getPowerUpSymbol(pu.kind));
            tvBadge.setTextColor(pu.color);
            tvName.setText(pu.name);
            tvDesc.setText(pu.description);

            Integer countObj = save.powerUpInventory.get(pu.kind);
            int count = countObj != null ? countObj : 0;
            tvOwned.setText("Owned: " + count);

            boolean canAfford = save.pointsBalance >= pu.price;
            btnBuy.setText("Buy · " + pu.price + " pts");
            btnBuy.setEnabled(canAfford);
            if (canAfford) {
                btnBuy.setBackgroundResource(R.drawable.bg_primary_cta);
                btnBuy.setTextColor(Color.WHITE);
            } else {
                btnBuy.setBackgroundResource(R.drawable.bg_pill_badge);
                btnBuy.setTextColor(Color.parseColor("#94A3B8"));
            }
            btnBuy.setOnClickListener(v -> listener.onBuyPowerUp(pu.kind));

            hubContentContainer.addView(card);
        }
    }

    private void renderWorldsTab(SaveData save) {
        addSectionHeader("Explore 4 Scenic Worlds");
        for (WorldDef w : GameCatalog.WORLDS) {
            View card = inflater.inflate(R.layout.item_world_card, hubContentContainer, false);
            View skyView = card.findViewById(R.id.viewWorldSky);
            View groundView = card.findViewById(R.id.viewWorldGround);
            TextView tvName = card.findViewById(R.id.tvWorldName);
            TextView tvSubtitle = card.findViewById(R.id.tvWorldSubtitle);
            TextView tvHint = card.findViewById(R.id.tvWorldHint);
            Button btnAction = card.findViewById(R.id.btnWorldAction);

            skyView.setBackgroundColor(w.previewSky);
            groundView.setBackgroundColor(w.previewGround);
            tvName.setText(w.name);
            tvSubtitle.setText(w.subtitle);
            tvHint.setText(w.unlockHint);

            boolean isUnlocked = save.unlockedWorlds.contains(w.id);
            boolean isSelected = save.selectedWorld == w.id;

            if (isSelected) {
                btnAction.setText("Selected");
                btnAction.setEnabled(false);
                btnAction.setBackgroundResource(R.drawable.bg_primary_cta);
                btnAction.setTextColor(Color.WHITE);
            } else if (isUnlocked) {
                btnAction.setText("Play");
                btnAction.setEnabled(true);
                btnAction.setBackgroundResource(R.drawable.bg_secondary_btn);
                btnAction.setTextColor(Color.parseColor("#0F172A"));
                btnAction.setOnClickListener(v -> listener.onBuyOrSelectWorld(w.id));
            } else {
                boolean canAfford = save.pointsBalance >= w.price;
                btnAction.setText(w.price + " pts");
                btnAction.setEnabled(canAfford);
                if (canAfford) {
                    btnAction.setBackgroundResource(R.drawable.bg_primary_cta);
                    btnAction.setTextColor(Color.WHITE);
                } else {
                    btnAction.setBackgroundResource(R.drawable.bg_pill_badge);
                    btnAction.setTextColor(Color.parseColor("#94A3B8"));
                }
                btnAction.setOnClickListener(v -> listener.onBuyOrSelectWorld(w.id));
            }

            hubContentContainer.addView(card);
        }
    }

    private void renderMissionsTab(SaveData save) {
        addSectionHeader("Today's Missions (" + save.dailyMissionsDate + ")");
        for (DailyMissionState m : save.dailyMissions) {
            View card = inflater.inflate(R.layout.item_mission_card, hubContentContainer, false);
            TextView tvTitle = card.findViewById(R.id.tvMissionTitle);
            TextView tvReward = card.findViewById(R.id.tvMissionReward);
            ProgressBar pb = card.findViewById(R.id.pbMissionProgress);
            TextView tvStatus = card.findViewById(R.id.tvMissionStatus);

            tvTitle.setText(m.title);
            tvReward.setText(m.completed ? "Completed!" : ("+" + m.reward + " pts"));
            tvReward.setTextColor(m.completed ? Color.parseColor("#059669") : Color.parseColor("#0F172A"));

            int pct = Math.min(100, Math.round((m.progress * 100f) / Math.max(1, m.target)));
            pb.setProgress(pct);
            tvStatus.setText(m.completed ? (m.target + " / " + m.target + " · Bonus awarded!") : (m.progress + " / " + m.target));
            hubContentContainer.addView(card);
        }
    }

    private void renderAchievementsTab(SaveData save) {
        addSectionHeader("Career Badges (" + save.unlockedAchievements.size() + " / " + GameCatalog.ACHIEVEMENTS.size() + ")");
        for (AchievementDef a : GameCatalog.ACHIEVEMENTS) {
            View card = inflater.inflate(R.layout.item_achievement_card, hubContentContainer, false);
            ImageView ivIcon = card.findViewById(R.id.ivAchIcon);
            TextView tvTitle = card.findViewById(R.id.tvAchTitle);
            TextView tvDesc = card.findViewById(R.id.tvAchDesc);
            TextView tvReward = card.findViewById(R.id.tvAchReward);

            boolean unlocked = save.unlockedAchievements.contains(a.id);
            ivIcon.setAlpha(unlocked ? 1f : 0.3f);
            tvTitle.setText(a.title);
            tvDesc.setText(a.description);
            tvReward.setText(unlocked ? "Unlocked!" : ("+" + a.reward + " pts"));
            tvReward.setTextColor(unlocked ? Color.parseColor("#059669") : Color.parseColor("#64748B"));

            hubContentContainer.addView(card);
        }
    }

    private void renderProfileTab(SaveData save) {
        LinearLayout card = new LinearLayout(context);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setBackgroundResource(R.drawable.bg_card_rounded);
        int pad = Math.round(16 * context.getResources().getDisplayMetrics().density);
        card.setPadding(pad, pad, pad, pad);

        LinearLayout headerRow = new LinearLayout(context);
        headerRow.setOrientation(LinearLayout.HORIZONTAL);
        headerRow.setGravity(android.view.Gravity.CENTER_VERTICAL);

        CharacterPreviewView avatar = new CharacterPreviewView(context);
        int avSize = Math.round(74 * context.getResources().getDisplayMetrics().density);
        avatar.setLayoutParams(new LinearLayout.LayoutParams(avSize, avSize));
        avatar.setCharacter(save.selectedCharacter, false);
        headerRow.addView(avatar);

        LinearLayout nameCol = new LinearLayout(context);
        nameCol.setOrientation(LinearLayout.VERTICAL);
        LinearLayout.LayoutParams colLp = new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f);
        colLp.setMargins(pad, 0, 0, 0);
        nameCol.setLayoutParams(colLp);

        TextView lbl = new TextView(context);
        lbl.setText("Runner Name");
        lbl.setTextSize(12f);
        lbl.setTextColor(Color.parseColor("#64748B"));
        nameCol.addView(lbl);

        EditText etName = new EditText(context);
        etName.setText(save.playerName);
        etName.setSingleLine(true);
        etName.setFilters(new InputFilter[]{new InputFilter.LengthFilter(18)});
        etName.setTextSize(16f);
        etName.setTextColor(Color.parseColor("#0F172A"));
        nameCol.addView(etName);

        Button btnSaveName = new Button(context);
        btnSaveName.setText("Save Name");
        btnSaveName.setAllCaps(false);
        btnSaveName.setBackgroundResource(R.drawable.bg_secondary_btn);
        btnSaveName.setOnClickListener(v -> listener.onUpdatePlayerName(etName.getText().toString()));
        nameCol.addView(btnSaveName);

        headerRow.addView(nameCol);
        card.addView(headerRow);
        hubContentContainer.addView(card);

        addSectionHeader("Lifetime Statistics");
        addStatRow("High Score", String.format(Locale.US, "%,d", save.highScore));
        addStatRow("Best Run Coins", String.valueOf(save.bestCoins));
        addStatRow("Total Coins Collected", String.format(Locale.US, "%,d", save.totalCoins));
        addStatRow("Points Balance", String.format(Locale.US, "%,d pts", save.pointsBalance));
        addStatRow("Lifetime Points Earned", String.format(Locale.US, "%,d pts", save.lifetimePoints));
        addStatRow("Games Played", String.valueOf(save.gamesPlayed));
        addStatRow("Obstacles Avoided", String.valueOf(save.totalObstaclesAvoided));
        addStatRow("Power-Ups Used", String.valueOf(save.totalPowerUpsUsed));
        addStatRow("Missions Completed", String.valueOf(save.completedMissionsTotal));
        addStatRow("Unlocked Characters", save.unlockedCharacters.size() + " / " + GameCatalog.CHARACTERS.size());

        Button btnReset = new Button(context);
        LinearLayout.LayoutParams resetLp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                Math.round(48 * context.getResources().getDisplayMetrics().density)
        );
        resetLp.setMargins(0, pad, 0, pad);
        btnReset.setLayoutParams(resetLp);
        btnReset.setAllCaps(false);
        btnReset.setTextColor(Color.WHITE);
        btnReset.setBackgroundColor(confirmResetArmed ? Color.parseColor("#BE123C") : Color.parseColor("#64748B"));
        btnReset.setText(confirmResetArmed ? "Tap Again to Confirm Full Reset" : "Reset All Saved Progress");
        btnReset.setOnClickListener(v -> {
            if (!confirmResetArmed) {
                confirmResetArmed = true;
                renderCurrentTab();
            } else {
                confirmResetArmed = false;
                listener.onResetAllData();
            }
        });
        hubContentContainer.addView(btnReset);
    }

    private void addStatRow(String label, String value) {
        LinearLayout row = new LinearLayout(context);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setBackgroundResource(R.drawable.bg_card_rounded);
        int pad = Math.round(12 * context.getResources().getDisplayMetrics().density);
        row.setPadding(pad, pad, pad, pad);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
        );
        lp.setMargins(0, 0, 0, Math.round(6 * context.getResources().getDisplayMetrics().density));
        row.setLayoutParams(lp);

        TextView tvL = new TextView(context);
        tvL.setLayoutParams(new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f));
        tvL.setText(label);
        tvL.setTextColor(Color.parseColor("#475569"));
        tvL.setTextSize(13f);

        TextView tvV = new TextView(context);
        tvV.setText(value);
        tvV.setTextColor(Color.parseColor("#0F172A"));
        tvV.setTextSize(14f);
        tvV.setTypeface(null, android.graphics.Typeface.BOLD);

        row.addView(tvL);
        row.addView(tvV);
        hubContentContainer.addView(row);
    }

    public static String getPowerUpSymbol(PowerUpKind kind) {
        switch (kind) {
            case MAGNET:
                return "U";
            case DOUBLE_COINS:
                return "2x";
            case SHIELD:
                return "O";
            case SPEED_BOOST:
                return ">>";
            default:
                return "*";
        }
    }
}
