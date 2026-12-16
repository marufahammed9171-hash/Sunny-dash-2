/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CharacterPreview, GameMenus, PowerUpIcon } from './components/GameMenus';
import {
  ACHIEVEMENTS,
  MISSION_30_DAYS,
  TOTAL_CALENDAR_DAYS,
  getCharacterDef,
  getDayMissionDef,
  getPowerUpDef,
  getWorldDef,
} from './game/catalog';
import { RunnerEngine } from './game/engine';
import { SoundEngine } from './game/sound';
import {
  applyTimeBasedUnlocks,
  claimDayMissionReward,
  getUnlockedMissionDay,
  loadSaveData,
  persistSaveData,
  refreshDailyMissionsIfNeeded,
  resetAllSaveData,
} from './game/storage';
import {
  CharacterId,
  GameHUDState,
  MenuTab,
  PowerUpKind,
  RunSummary,
  SaveData,
  WeatherKind,
  WorldId,
} from './game/types';

const WEATHER_META: Record<WeatherKind, { label: string }> = {
  sunny: { label: 'Sunny' },
  cloudy: { label: 'Cloudy' },
  rainy: { label: 'Rainy' },
  snowy: { label: 'Snowy' },
};

const ALL_POWERUPS: PowerUpKind[] = ['magnet', 'shield', 'double_coins', 'speed_boost'];

interface ToastItem {
  id: number;
  title: string;
  subtitle?: string;
}

function CoinIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="#F59E0B" />
      <circle cx="12" cy="12" r="8" fill="#FACC15" />
      <circle cx="12" cy="12" r="5.5" fill="none" stroke="#D97706" strokeWidth="1.5" />
      <rect x="11" y="8" width="2" height="8" rx="1" fill="#FEF9C3" />
    </svg>
  );
}

function TrophyIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
      <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
      <path d="M4 22h16" />
      <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
      <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
      <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
    </svg>
  );
}

function WeatherIcon({ weather, className = 'w-4 h-4' }: { weather: WeatherKind; className?: string }) {
  if (weather === 'sunny') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={`${className} text-amber-500`} aria-hidden="true">
        <circle cx="12" cy="12" r="4" fill="#FACC15" />
        <path d="M12 2v2" />
        <path d="M12 20v2" />
        <path d="m4.93 4.93 1.41 1.41" />
        <path d="m17.66 17.66 1.41 1.41" />
        <path d="M2 12h2" />
        <path d="M20 12h2" />
        <path d="m6.34 17.66-1.41 1.41" />
        <path d="m19.07 4.93-1.41 1.41" />
      </svg>
    );
  }
  if (weather === 'cloudy') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={`${className} text-slate-500`} aria-hidden="true">
        <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" fill="#E2E8F0" />
      </svg>
    );
  }
  if (weather === 'rainy') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={`${className} text-sky-600`} aria-hidden="true">
        <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" />
        <path d="M8 19v2" />
        <path d="M12 17v2" />
        <path d="M16 19v2" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={`${className} text-cyan-600`} aria-hidden="true">
      <line x1="2" x2="22" y1="12" y2="12" />
      <line x1="12" x2="12" y1="2" y2="22" />
      <path d="m20 16-4-4 4-4" />
      <path d="m4 8 4 4-4 4" />
      <path d="m16 4-4 4-4-4" />
      <path d="m8 20 4-4 4 4" />
    </svg>
  );
}

function PauseIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <rect x="6" y="5" width="4.5" height="14" rx="1.5" />
      <rect x="13.5" y="5" width="4.5" height="14" rx="1.5" />
    </svg>
  );
}

function PlayIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M7.5 5.25a1 1 0 0 1 1.52-.85l10.2 6.75a1 1 0 0 1 0 1.7l-10.2 6.75a1 1 0 0 1-1.52-.85V5.25Z" />
    </svg>
  );
}

function MusicIcon({ enabled, className = 'w-5 h-5' }: { enabled: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M9 18V5l12-2v13" />
      <circle cx="6" cy="18" r="3" fill="currentColor" stroke="none" />
      <circle cx="18" cy="16" r="3" fill="currentColor" stroke="none" />
      {!enabled && <line x1="3" y1="3" x2="21" y2="21" strokeWidth="2.4" />}
    </svg>
  );
}

function SoundIcon({ muted, className = 'w-5 h-5' }: { muted: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" stroke="none" />
      {muted ? (
        <>
          <line x1="22" y1="9" x2="16" y2="15" />
          <line x1="16" y1="9" x2="22" y2="15" />
        </>
      ) : (
        <>
          <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
          <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
        </>
      )}
    </svg>
  );
}

function FullscreenIcon({ isFullscreen, className = 'w-5 h-5' }: { isFullscreen: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      {isFullscreen ? (
        <>
          <path d="M8 3v3a2 2 0 0 1-2 2H3" />
          <path d="M21 8h-3a2 2 0 0 1-2-2V3" />
          <path d="M3 16h3a2 2 0 0 1 2 2v3" />
          <path d="M16 21v-3a2 2 0 0 1 2-2h3" />
        </>
      ) : (
        <>
          <path d="M3 7V5a2 2 0 0 1 2-2h2" />
          <path d="M17 3h2a2 2 0 0 1 2 2v2" />
          <path d="M21 17v2a2 2 0 0 1-2 2h-2" />
          <path d="M7 21H5a2 2 0 0 1-2-2v-2" />
        </>
      )}
    </svg>
  );
}

function RestartIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  );
}

function RotatePhoneIcon({ className = 'w-12 h-12' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect x="6" y="2" width="12" height="20" rx="2.5" />
      <line x1="12" y1="18" x2="12.01" y2="18" strokeWidth="2.5" />
    </svg>
  );
}

function unlockAchievementsForSave(
  draft: SaveData
): { nextSave: SaveData; unlockedIds: string[] } {
  const unlockedSet = new Set(draft.unlockedAchievements);
  const newlyUnlocked: string[] = [];

  const check = (id: string, condition: boolean) => {
    if (condition && !unlockedSet.has(id)) {
      unlockedSet.add(id);
      newlyUnlocked.push(id);
    }
  };

  check('first_game', draft.gamesPlayed >= 1);
  check('coins_100', draft.totalCoins >= 100);
  check('high_score_400', draft.highScore >= 400);
  check('unlock_character', draft.unlockedCharacters.length > 1);
  check('visit_all_worlds', draft.visitedWorlds.length >= 4);
  check('power_player', draft.totalPowerUpsUsed >= 8);

  if (newlyUnlocked.length === 0) {
    return { nextSave: draft, unlockedIds: [] };
  }

  let rewardBonus = 0;
  for (const id of newlyUnlocked) {
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (def) rewardBonus += def.reward;
  }

  return {
    nextSave: {
      ...draft,
      unlockedAchievements: Array.from(unlockedSet),
      pointsBalance: draft.pointsBalance + rewardBonus,
      lifetimePoints: draft.lifetimePoints + rewardBonus,
    },
    unlockedIds: newlyUnlocked,
  };
}

export default function App() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const soundRef = useRef<SoundEngine | null>(null);
  const engineRef = useRef<RunnerEngine | null>(null);
  const activeJumpPointerIdRef = useRef<number | null>(null);
  const toastIdRef = useRef<number>(1);

  const [saveData, setSaveData] = useState<SaveData>(() => loadSaveData());
  const [hud, setHud] = useState<GameHUDState>(() => ({
    status: 'TITLE_MENU',
    score: 0,
    distance: 0,
    coins: 0,
    coinPoints: 0,
    highScore: saveData.highScore,
    bestCoins: saveData.bestCoins,
    isNewBest: false,
    speedMultiplier: 1.0,
    weather: 'sunny',
    world: saveData.selectedWorld,
    character: saveData.selectedCharacter,
    activePowerUps: { magnet: 0, shield: 0, double_coins: 0, speed_boost: 0 },
    runTimeSeconds: 0,
  }));

  const [menuTab, setMenuTab] = useState<MenuTab>('none');
  const [lastRunSummary, setLastRunSummary] = useState<RunSummary | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [musicEnabled, setMusicEnabled] = useState<boolean>(true);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isPortraitMobile, setIsPortraitMobile] = useState<boolean>(false);
  const [dismissedPortrait, setDismissedPortrait] = useState<boolean>(false);
  const [orientationFallbackNote, setOrientationFallbackNote] = useState<string>('');

  const saveRef = useRef<SaveData>(saveData);
  saveRef.current = saveData;
  const notifiedTimeCharsRef = useRef<Set<string>>(new Set());

  const prevUnlockedMissionDayRef = useRef<number>(
    getUnlockedMissionDay(saveData.firstLaunchTimestamp)
  );

  const runPrevStatsRef = useRef({
    coins: 0,
    obstaclesAvoided: 0,
    doubleJumps: 0,
    powerUpsCollected: 0,
    distance: 0,
  });

  const pushToast = useCallback((title: string, subtitle?: string) => {
    const id = toastIdRef.current++;
    setToasts((prev) => [...prev.slice(-2), { id, title, subtitle }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const commitSave = useCallback((updater: (prev: SaveData) => SaveData) => {
    setSaveData((prev) => {
      const next = updater(prev);
      saveRef.current = next;
      persistSaveData(next);
      return next;
    });
  }, []);

  const evaluateTimeUnlocks = useCallback(
    (timestamp: number) => {
      const { nextSave, unlockedNow } = applyTimeBasedUnlocks(saveRef.current, timestamp);
      if (unlockedNow.length === 0) return;

      const { nextSave: withAch, unlockedIds } = unlockAchievementsForSave(nextSave);
      saveRef.current = withAch;
      persistSaveData(withAch);
      setSaveData(withAch);

      soundRef.current?.playAchievement();
      for (const char of unlockedNow) {
        if (!notifiedTimeCharsRef.current.has(char.id)) {
          notifiedTimeCharsRef.current.add(char.id);
          pushToast(
            `Character Unlocked: ${char.name}!`,
            'Time-lock complete — select it in the Shop!'
          );
        }
      }
      for (const id of unlockedIds) {
        const ach = ACHIEVEMENTS.find((a) => a.id === id);
        if (ach) {
          pushToast(`Achievement: ${ach.title}`, `+${ach.reward} pts bonus!`);
        }
      }
    },
    [pushToast]
  );

  // Sync daily missions & live time-based character unlocks on mount, focus, and every second
  useEffect(() => {
    const initialNow = Date.now();
    setNowMs(initialNow);
    evaluateTimeUnlocks(initialNow);
    prevUnlockedMissionDayRef.current = getUnlockedMissionDay(
      saveRef.current.firstLaunchTimestamp,
      initialNow
    );

    const ticker = window.setInterval(() => {
      const now = Date.now();
      setNowMs(now);
      evaluateTimeUnlocks(now);
      const nextDay = getUnlockedMissionDay(saveRef.current.firstLaunchTimestamp, now);
      if (nextDay > prevUnlockedMissionDayRef.current) {
        prevUnlockedMissionDayRef.current = nextDay;
        const unlockedDef = getDayMissionDef(nextDay);
        soundRef.current?.playAchievement();
        pushToast(
          `Day ${nextDay} Mission Unlocked!`,
          unlockedDef.title
        );
      }
    }, 1000);

    const onFocusSync = () => {
      const now = Date.now();
      setNowMs(now);
      setSaveData((prev) => {
        const refreshed = refreshDailyMissionsIfNeeded(prev);
        saveRef.current = refreshed;
        return refreshed;
      });
      evaluateTimeUnlocks(now);
    };

    window.addEventListener('focus', onFocusSync);
    return () => {
      window.clearInterval(ticker);
      window.removeEventListener('focus', onFocusSync);
    };
  }, [evaluateTimeUnlocks]);

  const handleLiveStatsRef = useRef<
    (stats: {
      coins: number;
      obstaclesAvoided: number;
      doubleJumps: number;
      powerUpsCollected: number;
      elapsedSeconds: number;
      score: number;
      distance: number;
    }) => void
  >(() => {});

  handleLiveStatsRef.current = (stats) => {
    const prevRun = runPrevStatsRef.current;
    const dCoins = Math.max(0, stats.coins - prevRun.coins);
    const dObs = Math.max(0, stats.obstaclesAvoided - prevRun.obstaclesAvoided);
    const dDj = Math.max(0, stats.doubleJumps - prevRun.doubleJumps);
    const dPow = Math.max(0, stats.powerUpsCollected - prevRun.powerUpsCollected);
    const dDist = Math.max(0, stats.distance - prevRun.distance);

    runPrevStatsRef.current = {
      coins: stats.coins,
      obstaclesAvoided: stats.obstaclesAvoided,
      doubleJumps: stats.doubleJumps,
      powerUpsCollected: stats.powerUpsCollected,
      distance: stats.distance,
    };

    const newlyCompletedMissions: { title: string; reward: number }[] = [];
    const newlyCompletedCalendar: { day: number; title: string; coins: number; xp: number }[] = [];
    const newlyUnlockedAchIds: string[] = [];
    const now = Date.now();

    commitSave((prev) => {
      const synced = refreshDailyMissionsIfNeeded(prev);
      const unlockedDay = getUnlockedMissionDay(synced.firstLaunchTimestamp, now);
      let bonusPoints = 0;
      let missionsDoneInc = 0;

      const nextMissions = synced.dailyMissions.map((m) => {
        if (m.completed) return m;
        let nextProgress = m.progress;
        if (m.metric === 'coins') nextProgress += dCoins;
        else if (m.metric === 'run_coins') nextProgress = Math.max(nextProgress, stats.coins);
        else if (m.metric === 'avoid_obstacles') nextProgress += dObs;
        else if (m.metric === 'double_jumps') nextProgress += dDj;
        else if (m.metric === 'collect_powerups') nextProgress += dPow;
        else if (m.metric === 'survive_seconds') nextProgress = Math.max(nextProgress, stats.elapsedSeconds);
        else if (m.metric === 'run_score') nextProgress = Math.max(nextProgress, stats.score);
        else if (m.metric === 'distance') nextProgress += dDist;

        if (nextProgress >= m.target) {
          bonusPoints += m.reward;
          missionsDoneInc += 1;
          newlyCompletedMissions.push({ title: m.title, reward: m.reward });
          return { ...m, progress: m.target, completed: true };
        }
        return { ...m, progress: nextProgress };
      });

      const nextCalendar = synced.missionCalendar.map((entry) => {
        if (entry.day > unlockedDay || entry.completed) return entry;
        const def = getDayMissionDef(entry.day);
        let nextProgress = entry.progress;
        if (def.metric === 'coins') nextProgress += dCoins;
        else if (def.metric === 'run_coins') nextProgress = Math.max(nextProgress, stats.coins);
        else if (def.metric === 'avoid_obstacles') nextProgress += dObs;
        else if (def.metric === 'double_jumps') nextProgress += dDj;
        else if (def.metric === 'collect_powerups') nextProgress += dPow;
        else if (def.metric === 'survive_seconds') nextProgress = Math.max(nextProgress, stats.elapsedSeconds);
        else if (def.metric === 'run_score') nextProgress = Math.max(nextProgress, stats.score);
        else if (def.metric === 'distance') nextProgress += dDist;

        if (nextProgress >= def.target) {
          missionsDoneInc += 1;
          newlyCompletedCalendar.push({
            day: def.day,
            title: def.title,
            coins: def.rewardCoins,
            xp: def.rewardXp,
          });
          return { ...entry, progress: def.target, completed: true };
        }
        return { ...entry, progress: nextProgress };
      });

      const draft: SaveData = {
        ...synced,
        totalObstaclesAvoided: synced.totalObstaclesAvoided + dObs,
        totalPowerUpsUsed: synced.totalPowerUpsUsed + dPow,
        completedMissionsTotal: synced.completedMissionsTotal + missionsDoneInc,
        pointsBalance: synced.pointsBalance + bonusPoints,
        lifetimePoints: synced.lifetimePoints + bonusPoints,
        dailyMissions: nextMissions,
        missionCalendar: nextCalendar,
      };

      const { nextSave, unlockedIds } = unlockAchievementsForSave(draft);
      newlyUnlockedAchIds.push(...unlockedIds);
      return nextSave;
    });

    if (
      newlyCompletedMissions.length > 0 ||
      newlyCompletedCalendar.length > 0 ||
      newlyUnlockedAchIds.length > 0
    ) {
      soundRef.current?.playAchievement();
    }
    for (const m of newlyCompletedCalendar) {
      pushToast(
        `Day ${m.day} Mission Complete!`,
        `${m.title} — Open Missions to claim +${m.coins} coins & +${m.xp} XP!`
      );
    }
    for (const m of newlyCompletedMissions) {
      pushToast(`Daily Bonus: ${m.title}`, `+${m.reward} pts added`);
    }
    for (const id of newlyUnlockedAchIds) {
      const ach = ACHIEVEMENTS.find((a) => a.id === id);
      if (ach) {
        pushToast(`Achievement: ${ach.title}`, `+${ach.reward} pts bonus!`);
      }
    }
  };

  const handleRunCompleteRef = useRef<(summary: RunSummary) => void>(() => {});

  handleRunCompleteRef.current = (summary) => {
    setLastRunSummary(summary);

    const newlyUnlockedWorlds: WorldId[] = [];
    const newlyUnlockedAchIds: string[] = [];
    const newlyCompletedCalendar: { day: number; title: string; coins: number; xp: number }[] = [];
    const now = Date.now();

    commitSave((prev) => {
      const synced = refreshDailyMissionsIfNeeded(prev);
      const unlockedDay = getUnlockedMissionDay(synced.firstLaunchTimestamp, now);
      const nextTotalCoins = synced.totalCoins + summary.coins;
      const nextHighScore = Math.max(synced.highScore, summary.score);
      const nextBestCoins = Math.max(synced.bestCoins, summary.coins);

      const visited = synced.visitedWorlds.includes(synced.selectedWorld)
        ? synced.visitedWorlds
        : [...synced.visitedWorlds, synced.selectedWorld];

      const unlockedWorlds = [...synced.unlockedWorlds];
      if (!unlockedWorlds.includes('desert') && summary.score >= 180) {
        unlockedWorlds.push('desert');
        newlyUnlockedWorlds.push('desert');
      }
      if (!unlockedWorlds.includes('snow') && nextTotalCoins >= 35) {
        unlockedWorlds.push('snow');
        newlyUnlockedWorlds.push('snow');
      }
      if (!unlockedWorlds.includes('night') && summary.score >= 450) {
        unlockedWorlds.push('night');
        newlyUnlockedWorlds.push('night');
      }

      let missionsDoneInc = 0;
      const nextCalendar = synced.missionCalendar.map((entry) => {
        if (entry.day > unlockedDay || entry.completed) return entry;
        const def = getDayMissionDef(entry.day);
        if (def.metric !== 'games_played') return entry;
        const nextProgress = entry.progress + 1;
        if (nextProgress >= def.target) {
          missionsDoneInc += 1;
          newlyCompletedCalendar.push({
            day: def.day,
            title: def.title,
            coins: def.rewardCoins,
            xp: def.rewardXp,
          });
          return { ...entry, progress: def.target, completed: true };
        }
        return { ...entry, progress: nextProgress };
      });

      const draft: SaveData = {
        ...synced,
        gamesPlayed: synced.gamesPlayed + 1,
        totalCoins: nextTotalCoins,
        highScore: nextHighScore,
        bestCoins: nextBestCoins,
        pointsBalance: synced.pointsBalance + summary.pointsEarned,
        lifetimePoints: synced.lifetimePoints + summary.pointsEarned,
        completedMissionsTotal: synced.completedMissionsTotal + missionsDoneInc,
        visitedWorlds: visited,
        unlockedWorlds,
        missionCalendar: nextCalendar,
      };

      const { nextSave, unlockedIds } = unlockAchievementsForSave(draft);
      newlyUnlockedAchIds.push(...unlockedIds);
      return nextSave;
    });

    if (
      newlyUnlockedWorlds.length > 0 ||
      newlyUnlockedAchIds.length > 0 ||
      newlyCompletedCalendar.length > 0
    ) {
      soundRef.current?.playAchievement();
    }
    for (const m of newlyCompletedCalendar) {
      pushToast(
        `Day ${m.day} Mission Complete!`,
        `${m.title} — Open Missions to claim +${m.coins} coins & +${m.xp} XP!`
      );
    }
    for (const wId of newlyUnlockedWorlds) {
      const wDef = getWorldDef(wId);
      pushToast(`World Unlocked: ${wDef.name}!`, 'Visit Worlds to play it');
    }
    for (const id of newlyUnlockedAchIds) {
      const ach = ACHIEVEMENTS.find((a) => a.id === id);
      if (ach) {
        pushToast(`Achievement: ${ach.title}`, `+${ach.reward} pts bonus!`);
      }
    }
  };

  // Check viewport orientation for landscape-first tablet/phone rotate prompt
  useEffect(() => {
    const evaluateOrientation = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const hasTouch =
        window.matchMedia?.('(pointer: coarse)').matches ||
        'ontouchstart' in window ||
        navigator.maxTouchPoints > 0;
      const isCompact = Math.min(w, h) < 1024;
      const portrait = (hasTouch || isCompact) && h > w;

      setIsPortraitMobile(portrait);
      if (!portrait) {
        setDismissedPortrait(false);
        setOrientationFallbackNote('');
      }
    };

    evaluateOrientation();
    window.addEventListener('resize', evaluateOrientation);
    window.addEventListener('orientationchange', evaluateOrientation);
    return () => {
      window.removeEventListener('resize', evaluateOrientation);
      window.removeEventListener('orientationchange', evaluateOrientation);
    };
  }, []);

  // Auto-pause active run if rotated into portrait while rotate-device overlay appears
  useEffect(() => {
    if (isPortraitMobile && !dismissedPortrait && engineRef.current?.getStatus() === 'PLAYING') {
      engineRef.current.pause();
    }
  }, [isPortraitMobile, dismissedPortrait]);

  // Track Fullscreen API state
  useEffect(() => {
    const syncFullscreen = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      setIsFullscreen(Boolean(doc.fullscreenElement || doc.webkitFullscreenElement));
    };

    document.addEventListener('fullscreenchange', syncFullscreen);
    document.addEventListener('webkitfullscreenchange', syncFullscreen);
    return () => {
      document.removeEventListener('fullscreenchange', syncFullscreen);
      document.removeEventListener('webkitfullscreenchange', syncFullscreen);
    };
  }, []);

  // Prevent accidental page scrolling during gameplay while allowing modal panels to scroll
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const preventTouchScroll = (e: TouchEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-scrollable]')) {
        return;
      }
      if (e.cancelable) {
        e.preventDefault();
      }
    };

    container.addEventListener('touchmove', preventTouchScroll, { passive: false });
    return () => {
      container.removeEventListener('touchmove', preventTouchScroll);
    };
  }, []);

  // Initialize SoundEngine and RunnerEngine once
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const sound = new SoundEngine();
    soundRef.current = sound;
    setIsMuted(sound.isMuted());
    setMusicEnabled(sound.isMusicEnabled());

    const initialSave = loadSaveData();
    const engine = new RunnerEngine(
      canvas,
      sound,
      {
        onHUDChange: (nextHud) => setHud(nextHud),
        onLiveStats: (stats) => handleLiveStatsRef.current(stats),
        onRunComplete: (summary) => handleRunCompleteRef.current(summary),
      },
      {
        highScore: initialSave.highScore,
        bestCoins: initialSave.bestCoins,
        worldId: initialSave.selectedWorld,
        characterId: initialSave.selectedCharacter,
      }
    );
    engineRef.current = engine;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      const w = rect.width || window.innerWidth;
      const h = rect.height || window.innerHeight;
      engine.resize(w, h);
    };

    updateSize();
    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateSize) : null;
    observer?.observe(container);
    window.addEventListener('resize', updateSize);

    engine.startLoop();

    const handleVisibility = () => {
      if (document.hidden) {
        sound.setMusicState({ paused: true });
        if (engine.getStatus() === 'PLAYING') {
          engine.pause();
        }
      } else if (engine.getStatus() !== 'PAUSED') {
        sound.setMusicState({ paused: false });
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('resize', updateSize);
      observer?.disconnect();
      engine.stopLoop();
      sound.dispose();
      engineRef.current = null;
    };
  }, []);

  // Sync selected character, world, and high score to engine whenever SaveData changes
  useEffect(() => {
    engineRef.current?.syncProfileSelection({
      highScore: saveData.highScore,
      bestCoins: saveData.bestCoins,
      worldId: saveData.selectedWorld,
      characterId: saveData.selectedCharacter,
    });
  }, [
    saveData.highScore,
    saveData.bestCoins,
    saveData.selectedWorld,
    saveData.selectedCharacter,
  ]);

  const requestLandscapeFullscreen = useCallback(async (fromRotatePrompt = false) => {
    soundRef.current?.unlock();
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    const rootEl = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };
    const currentlyFullscreen = Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);

    if (currentlyFullscreen && !fromRotatePrompt) {
      try {
        if (doc.exitFullscreen) {
          await doc.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        }
      } catch {
        // Ignore exit errors
      }
      try {
        (screen.orientation as ScreenOrientation & { unlock?: () => void })?.unlock?.();
      } catch {
        // Ignore unlock errors
      }
      return;
    }

    let fullscreenEntered = currentlyFullscreen;
    if (!currentlyFullscreen) {
      try {
        if (rootEl.requestFullscreen) {
          await rootEl.requestFullscreen({ navigationUI: 'hide' } as FullscreenOptions);
          fullscreenEntered = true;
        } else if (rootEl.webkitRequestFullscreen) {
          await rootEl.webkitRequestFullscreen();
          fullscreenEntered = true;
        }
      } catch {
        fullscreenEntered = false;
      }
    }

    let lockedLandscape = false;
    try {
      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (orientation: 'landscape' | 'landscape-primary') => Promise<void>;
      };
      if (orientation?.lock) {
        await orientation.lock('landscape');
        lockedLandscape = true;
      }
    } catch {
      lockedLandscape = false;
    }

    if (fromRotatePrompt && !lockedLandscape) {
      setOrientationFallbackNote(
        fullscreenEntered
          ? 'Automatic rotation is restricted by this browser. Rotate your device manually or continue in portrait.'
          : 'Fullscreen landscape lock is unavailable on this browser. Rotate your device manually or continue in portrait.'
      );
    }
  }, []);

  const handleToggleMute = useCallback(() => {
    const sound = soundRef.current;
    if (!sound) return;
    const nextMuted = sound.toggleMute();
    setIsMuted(nextMuted);
  }, []);

  const handleToggleMusic = useCallback(() => {
    const sound = soundRef.current;
    if (!sound) return;
    const nextEnabled = sound.toggleMusic();
    setMusicEnabled(nextEnabled);
  }, []);

  const handleStart = useCallback(() => {
    setMenuTab('none');
    setLastRunSummary(null);
    runPrevStatsRef.current = {
      coins: 0,
      obstaclesAvoided: 0,
      doubleJumps: 0,
      powerUpsCollected: 0,
      distance: 0,
    };

    // Mark current world visited & check Visit All Worlds achievement
    const newlyUnlockedAchIds: string[] = [];
    commitSave((prev) => {
      const visited = prev.visitedWorlds.includes(prev.selectedWorld)
        ? prev.visitedWorlds
        : [...prev.visitedWorlds, prev.selectedWorld];
      const { nextSave, unlockedIds } = unlockAchievementsForSave({
        ...prev,
        visitedWorlds: visited,
      });
      newlyUnlockedAchIds.push(...unlockedIds);
      return nextSave;
    });

    for (const id of newlyUnlockedAchIds) {
      const ach = ACHIEVEMENTS.find((a) => a.id === id);
      if (ach) {
        soundRef.current?.playAchievement();
        pushToast(`Achievement: ${ach.title}`, `+${ach.reward} pts bonus!`);
      }
    }

    engineRef.current?.startNewRun();
  }, [commitSave, pushToast]);

  const handleTogglePause = useCallback(() => {
    engineRef.current?.togglePause();
  }, []);

  const handleReturnHome = useCallback(() => {
    setMenuTab('none');
    setLastRunSummary(null);
    engineRef.current?.returnToTitle();
  }, []);

  const handleBuyOrSelectCharacter = useCallback(
    (charId: CharacterId) => {
      soundRef.current?.unlock();
      const char = getCharacterDef(charId);
      const newlyUnlockedAchIds: string[] = [];

      commitSave((prev) => {
        if (prev.unlockedCharacters.includes(charId)) {
          soundRef.current?.playTick();
          return { ...prev, selectedCharacter: charId };
        }
        if (char.unlockAfterDays || char.price <= 0 || prev.pointsBalance < char.price) {
          return prev;
        }
        soundRef.current?.playPurchase();
        const draft: SaveData = {
          ...prev,
          pointsBalance: Math.max(0, prev.pointsBalance - char.price),
          unlockedCharacters: [...prev.unlockedCharacters, charId],
          selectedCharacter: charId,
        };
        const { nextSave, unlockedIds } = unlockAchievementsForSave(draft);
        newlyUnlockedAchIds.push(...unlockedIds);
        return nextSave;
      });

      for (const id of newlyUnlockedAchIds) {
        const ach = ACHIEVEMENTS.find((a) => a.id === id);
        if (ach) {
          soundRef.current?.playAchievement();
          pushToast(`Achievement: ${ach.title}`, `+${ach.reward} pts bonus!`);
        }
      }
    },
    [commitSave, pushToast]
  );

  const handleBuyPowerUp = useCallback(
    (kind: PowerUpKind) => {
      soundRef.current?.unlock();
      const pu = getPowerUpDef(kind);
      commitSave((prev) => {
        if (pu.price <= 0 || prev.pointsBalance < pu.price) return prev;
        soundRef.current?.playPurchase();
        return {
          ...prev,
          pointsBalance: Math.max(0, prev.pointsBalance - pu.price),
          powerUpInventory: {
            ...prev.powerUpInventory,
            [kind]: (prev.powerUpInventory[kind] || 0) + 1,
          },
        };
      });
    },
    [commitSave]
  );

  const handleUseInventoryPowerUp = useCallback(
    (kind: PowerUpKind) => {
      const engine = engineRef.current;
      if (!engine || engine.getStatus() !== 'PLAYING') return;
      const currentCount = saveRef.current.powerUpInventory[kind] || 0;
      if (currentCount <= 0) return;

      const nextSave: SaveData = {
        ...saveRef.current,
        powerUpInventory: {
          ...saveRef.current.powerUpInventory,
          [kind]: currentCount - 1,
        },
      };
      saveRef.current = nextSave;
      persistSaveData(nextSave);
      setSaveData(nextSave);

      engine.activatePowerUp(kind, false);
    },
    []
  );

  const handleBuyOrSelectWorld = useCallback(
    (worldId: WorldId) => {
      soundRef.current?.unlock();
      const world = getWorldDef(worldId);
      const newlyUnlockedAchIds: string[] = [];

      commitSave((prev) => {
        if (prev.unlockedWorlds.includes(worldId)) {
          soundRef.current?.playTick();
          const visited = prev.visitedWorlds.includes(worldId)
            ? prev.visitedWorlds
            : [...prev.visitedWorlds, worldId];
          const { nextSave, unlockedIds } = unlockAchievementsForSave({
            ...prev,
            selectedWorld: worldId,
            visitedWorlds: visited,
          });
          newlyUnlockedAchIds.push(...unlockedIds);
          return nextSave;
        }
        if (world.price <= 0 || prev.pointsBalance < world.price) return prev;
        soundRef.current?.playPurchase();
        const visited = prev.visitedWorlds.includes(worldId)
          ? prev.visitedWorlds
          : [...prev.visitedWorlds, worldId];
        const { nextSave, unlockedIds } = unlockAchievementsForSave({
          ...prev,
          pointsBalance: Math.max(0, prev.pointsBalance - world.price),
          unlockedWorlds: [...prev.unlockedWorlds, worldId],
          selectedWorld: worldId,
          visitedWorlds: visited,
        });
        newlyUnlockedAchIds.push(...unlockedIds);
        return nextSave;
      });

      for (const id of newlyUnlockedAchIds) {
        const ach = ACHIEVEMENTS.find((a) => a.id === id);
        if (ach) {
          soundRef.current?.playAchievement();
          pushToast(`Achievement: ${ach.title}`, `+${ach.reward} pts bonus!`);
        }
      }
    },
    [commitSave, pushToast]
  );

  const handleUpdatePlayerName = useCallback(
    (name: string) => {
      commitSave((prev) => ({
        ...prev,
        playerName: name.trim().slice(0, 18) || 'Explorer',
      }));
    },
    [commitSave]
  );

  const handleClaimMissionReward = useCallback(
    (day: number) => {
      soundRef.current?.unlock();
      const { nextSave, claimedMission } = claimDayMissionReward(saveRef.current, day, Date.now());
      if (!claimedMission) return;

      saveRef.current = nextSave;
      persistSaveData(nextSave);
      setSaveData(nextSave);

      soundRef.current?.playPurchase();
      const parts = [
        `+${claimedMission.rewardCoins} Coins`,
        `+${claimedMission.rewardXp} XP`,
        claimedMission.rewardItem ? claimedMission.rewardItem.label : '',
      ].filter(Boolean);
      pushToast(`Day ${claimedMission.day} Reward Claimed!`, parts.join(' · '));
    },
    [pushToast]
  );

  const handleResetAllData = useCallback(() => {
    const fresh = resetAllSaveData();
    saveRef.current = fresh;
    notifiedTimeCharsRef.current.clear();
    prevUnlockedMissionDayRef.current = getUnlockedMissionDay(fresh.firstLaunchTimestamp);
    setSaveData(fresh);
    setLastRunSummary(null);
    soundRef.current?.playTick();
    engineRef.current?.syncProfileSelection({
      highScore: fresh.highScore,
      bestCoins: fresh.bestCoins,
      worldId: fresh.selectedWorld,
      characterId: fresh.selectedCharacter,
    });
    pushToast('Progress Reset', 'All saved data has been cleared.');
  }, [pushToast]);

  // Keyboard controls (ignored while typing or browsing menus)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const targetTag = (e.target as HTMLElement | null)?.tagName;
      if (targetTag === 'INPUT' || targetTag === 'TEXTAREA') return;

      if (menuTab !== 'none') {
        if (e.code === 'Escape') {
          e.preventDefault();
          setMenuTab('none');
        }
        return;
      }

      if (e.code === 'Escape' && menuTab !== 'none') {
        e.preventDefault();
        setMenuTab('none');
        return;
      }

      if (menuTab !== 'none' || (isPortraitMobile && !dismissedPortrait)) {
        return;
      }

      const engine = engineRef.current;
      if (!engine) return;

      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        if (!e.repeat) {
          if (engine.getStatus() === 'GAME_OVER') {
            handleStart();
          } else {
            engine.pressJump();
          }
        }
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        engine.setFastFall(true);
      } else if (e.code === 'KeyP' || e.code === 'Escape') {
        if (!e.repeat && (engine.getStatus() === 'PLAYING' || engine.getStatus() === 'PAUSED')) {
          e.preventDefault();
          engine.togglePause();
        }
      } else if (e.code === 'KeyM') {
        if (!e.repeat) {
          e.preventDefault();
          handleToggleMute();
        }
      } else if (e.code === 'KeyB') {
        if (!e.repeat) {
          e.preventDefault();
          handleToggleMusic();
        }
      } else if (e.code === 'KeyF') {
        if (!e.repeat) {
          e.preventDefault();
          void requestLandscapeFullscreen(false);
        }
      } else if (e.code === 'Enter') {
        if (!e.repeat && (engine.getStatus() === 'TITLE_MENU' || engine.getStatus() === 'GAME_OVER')) {
          e.preventDefault();
          handleStart();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const engine = engineRef.current;
      if (!engine) return;

      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        engine.releaseJump();
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        engine.setFastFall(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [dismissedPortrait, handleStart, handleToggleMute, handleToggleMusic, isPortraitMobile, menuTab, requestLandscapeFullscreen]);

  // Stage pointer handler (tap anywhere on the screen to jump/double-jump)
  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (menuTab !== 'none') return;
    const target = e.target as HTMLElement;
    if (target.closest('[data-ui-control]')) return;

    soundRef.current?.unlock();
    const engine = engineRef.current;
    if (!engine) return;

    if (engine.getStatus() === 'PLAYING') {
      activeJumpPointerIdRef.current = e.pointerId;
      engine.pressJump();
    }
  };

  const handleStagePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activeJumpPointerIdRef.current === e.pointerId) {
      activeJumpPointerIdRef.current = null;
      engineRef.current?.releaseJump();
    }
  };

  const showRotateOverlay = isPortraitMobile && !dismissedPortrait;
  const equippedChar = getCharacterDef(saveData.selectedCharacter);
  const equippedWorld = getWorldDef(saveData.selectedWorld);
  const activePowerUpList = ALL_POWERUPS.filter((k) => hud.activePowerUps[k] > 0);
  const ownedInventoryList = ALL_POWERUPS.filter((k) => (saveData.powerUpInventory[k] || 0) > 0);

  const unlockedMissionDay = getUnlockedMissionDay(saveData.firstLaunchTimestamp, nowMs);
  const calendarCompletedCount = saveData.missionCalendar.filter((m) => m.completed).length;
  const unclaimedReadyCount = saveData.missionCalendar.filter(
    (m) => m.day <= unlockedMissionDay && m.completed && !m.claimed
  ).length;
  const activeTrackMissionState =
    saveData.missionCalendar.find(
      (m) => m.day <= unlockedMissionDay && !m.completed
    ) ||
    saveData.missionCalendar.find((m) => m.day === unlockedMissionDay) ||
    saveData.missionCalendar[0];
  const activeTrackMissionDef = activeTrackMissionState
    ? getDayMissionDef(activeTrackMissionState.day)
    : MISSION_30_DAYS[0];

  return (
    <div
      ref={containerRef}
      onPointerDown={handleStagePointerDown}
      onPointerUp={handleStagePointerUp}
      onPointerCancel={handleStagePointerUp}
      onContextMenu={(e) => e.preventDefault()}
      className="fixed inset-0 w-full h-full h-[100dvh] overflow-hidden game-surface bg-sky-400"
    >
      {/* Full-Bleed HiDPI Game Canvas */}
      <canvas ref={canvasRef} className="block w-full h-full touch-none" />

      {/* Top HUD Bar */}
      <header className="pointer-events-none absolute top-0 left-0 right-0 z-20 flex items-start justify-between gap-2 px-2.5 py-2 sm:px-5 sm:py-3">
        <div className="flex flex-col gap-1.5">
          {/* Live Score, Coins, Saved Points, Best & Weather */}
          <div
            data-ui-control="true"
            className="pointer-events-auto flex items-center gap-2.5 sm:gap-4 rounded-2xl bg-white/88 backdrop-blur-md px-3 py-1.5 sm:px-4 sm:py-2 shadow-sm border border-white/70 text-slate-900"
          >
            <div className="flex flex-col">
              <span className="text-[10px] sm:text-[11px] font-semibold tracking-wide text-slate-500">Score</span>
              <span className="font-display text-base sm:text-2xl font-bold leading-tight tabular-nums text-slate-900">
                {hud.score.toLocaleString()}
              </span>
            </div>

            <div className="h-6 sm:h-7 w-px bg-slate-200" aria-hidden="true" />

            <div className="flex items-center gap-1.5">
              <CoinIcon className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
              <div className="flex flex-col">
                <span className="text-[10px] sm:text-[11px] font-semibold tracking-wide text-slate-500">
                  Coins
                </span>
                <span className="font-display text-sm sm:text-xl font-bold leading-tight tabular-nums text-amber-600">
                  {hud.coins}
                </span>
              </div>
            </div>

            <div className="h-6 sm:h-7 w-px bg-slate-200" aria-hidden="true" />

            <div className="flex flex-col">
              <span className="text-[10px] sm:text-[11px] font-semibold tracking-wide text-slate-500">Points</span>
              <span className="font-display text-sm sm:text-lg font-bold leading-tight tabular-nums text-emerald-700">
                {saveData.pointsBalance.toLocaleString()}
              </span>
            </div>

            <div className="hidden min-[520px]:block h-6 sm:h-7 w-px bg-slate-200" aria-hidden="true" />

            <div className="hidden min-[520px]:flex items-center gap-1.5">
              <TrophyIcon className="w-4 h-4 text-orange-500 shrink-0" />
              <div className="flex flex-col">
                <span className="text-[10px] sm:text-[11px] font-semibold tracking-wide text-slate-500">Best</span>
                <span className="font-display text-sm sm:text-xl font-bold leading-tight tabular-nums text-slate-800">
                  {hud.highScore.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="hidden sm:block h-6 sm:h-7 w-px bg-slate-200" aria-hidden="true" />

            <div className="hidden sm:flex items-center gap-1.5 text-xs font-semibold text-slate-700 whitespace-nowrap">
              <WeatherIcon weather={hud.weather} className="w-4 h-4 shrink-0" />
              <span>{WEATHER_META[hud.weather].label}</span>
              <span className="hidden lg:inline text-slate-300">·</span>
              <span className="hidden lg:inline">{equippedWorld.name}</span>
            </div>
          </div>

          {/* Live Active Mission Progress Tracker During Gameplay */}
          {hud.status === 'PLAYING' && activeTrackMissionState && (
            <div className="inline-flex items-center gap-2 self-start rounded-xl bg-white/88 backdrop-blur-md px-2.5 py-1 shadow-xs border border-white/80 text-[11px] font-bold text-slate-800">
              <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-amber-900">
                Day {activeTrackMissionDef.day}
              </span>
              <span className="max-w-[140px] sm:max-w-none truncate">{activeTrackMissionDef.title}</span>
              {activeTrackMissionState.completed ? (
                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-1.5 py-0.5 text-emerald-700">
                  ✓ {activeTrackMissionState.claimed ? 'Done' : 'Claim!'}
                </span>
              ) : (
                <span className="tabular-nums text-orange-600">
                  {activeTrackMissionState.progress}/{activeTrackMissionDef.target}
                </span>
              )}
            </div>
          )}

          {/* Active Power-Up Duration Badges */}
          {hud.status === 'PLAYING' && activePowerUpList.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {activePowerUpList.map((kind) => {
                const def = getPowerUpDef(kind);
                const secs = Math.ceil(hud.activePowerUps[kind]);
                return (
                  <div
                    key={kind}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white/92 backdrop-blur-md px-2.5 py-1 shadow-xs border border-white text-xs font-bold text-slate-900"
                  >
                    <span
                      className="flex items-center justify-center w-5 h-5 rounded-md"
                      style={{ backgroundColor: def.bgColor, color: def.color }}
                    >
                      <PowerUpIcon kind={kind} className="w-3.5 h-3.5" />
                    </span>
                    <span>{def.name}</span>
                    <span className="tabular-nums text-slate-600">
                      {kind === 'shield' ? 'Ready' : `${secs}s`}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Action Controls (Pause, Music ON/OFF, SFX, Fullscreen) */}
        <div data-ui-control="true" className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 shrink-0">
          {(hud.status === 'PLAYING' || hud.status === 'PAUSED') && (
            <button
              type="button"
              onClick={handleTogglePause}
              aria-label={hud.status === 'PAUSED' ? 'Resume game' : 'Pause game'}
              className="flex items-center justify-center min-h-[44px] min-w-[44px] rounded-xl bg-white/88 hover:bg-white active:scale-95 backdrop-blur-md text-slate-800 shadow-sm border border-white/70 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
            >
              {hud.status === 'PAUSED' ? <PlayIcon className="w-5 h-5" /> : <PauseIcon className="w-5 h-5" />}
            </button>
          )}

          <button
            type="button"
            onClick={handleToggleMusic}
            aria-label={musicEnabled ? 'Turn music off' : 'Turn music on'}
            aria-pressed={musicEnabled}
            className={`flex items-center justify-center gap-1.5 min-h-[44px] px-2.5 sm:px-3 rounded-xl backdrop-blur-md shadow-sm border transition-all cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500 active:scale-95 ${
              musicEnabled
                ? 'bg-white/90 hover:bg-white text-slate-800 border-white/70'
                : 'bg-slate-200/85 hover:bg-slate-200 text-slate-500 border-white/50'
            }`}
          >
            <MusicIcon enabled={musicEnabled} className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
            <span className="hidden sm:inline text-xs font-bold">
              {musicEnabled ? 'Music On' : 'Music Off'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={isMuted ? 'Unmute sound effects' : 'Mute sound effects'}
            aria-pressed={!isMuted}
            className="flex items-center justify-center min-h-[44px] min-w-[44px] rounded-xl bg-white/88 hover:bg-white active:scale-95 backdrop-blur-md text-slate-800 shadow-sm border border-white/70 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
          >
            <SoundIcon muted={isMuted} className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => void requestLandscapeFullscreen(false)}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen landscape'}
            className="flex items-center justify-center min-h-[44px] min-w-[44px] rounded-xl bg-white/88 hover:bg-white active:scale-95 backdrop-blur-md text-slate-800 shadow-sm border border-white/70 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
          >
            <FullscreenIcon isFullscreen={isFullscreen} className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Non-Intrusive Achievement / Mission / Unlock Toasts */}
      {toasts.length > 0 && (
        <div className="pointer-events-none fixed top-16 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-1.5 w-full max-w-xs px-3">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="w-full rounded-2xl bg-slate-900/92 text-white px-4 py-2.5 shadow-xl border border-white/15 text-center backdrop-blur-md"
            >
              <div className="font-display text-sm font-bold text-amber-300">{toast.title}</div>
              {toast.subtitle && <div className="text-xs text-slate-200">{toast.subtitle}</div>}
            </div>
          ))}
        </div>
      )}

      {/* Quick-Use Power-Up Inventory Buttons During Gameplay */}
      {hud.status === 'PLAYING' && ownedInventoryList.length > 0 && (
        <div
          data-ui-control="true"
          className="absolute bottom-3 right-3 sm:bottom-4 sm:right-5 z-20 flex items-center gap-2"
        >
          {ownedInventoryList.map((kind) => {
            const def = getPowerUpDef(kind);
            const qty = saveData.powerUpInventory[kind] || 0;
            const isActive = hud.activePowerUps[kind] > 0;
            return (
              <button
                key={kind}
                type="button"
                onClick={() => handleUseInventoryPowerUp(kind)}
                disabled={isActive}
                title={`Activate ${def.name} (${qty} left)`}
                className={`flex items-center gap-1.5 min-h-[44px] px-3 py-1.5 rounded-2xl shadow-md border transition-all cursor-pointer active:scale-95 ${
                  isActive
                    ? 'bg-emerald-100/90 border-emerald-400 text-emerald-900 opacity-80'
                    : 'bg-white/94 hover:bg-white border-white text-slate-900'
                }`}
              >
                <span
                  className="flex items-center justify-center w-6 h-6 rounded-lg"
                  style={{ backgroundColor: def.bgColor, color: def.color }}
                >
                  <PowerUpIcon kind={kind} className="w-4 h-4" />
                </span>
                <span className="hidden sm:inline text-xs font-bold">{def.name}</span>
                <span className="rounded-md bg-slate-900 text-white text-[11px] font-bold px-1.5 py-0.5 tabular-nums">
                  x{qty}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Title Menu Overlay */}
      {hud.status === 'TITLE_MENU' && menuTab === 'none' && !showRotateOverlay && (
        <div className="absolute inset-0 z-30 flex items-center justify-center p-3 sm:p-4 bg-slate-950/15">
          <div
            data-ui-control="true"
            data-scrollable="true"
            className="scrollable-panel w-full max-w-lg rounded-3xl bg-white/95 backdrop-blur-md p-5 sm:p-6 [@media(max-height:460px)]:p-4 shadow-xl border border-white text-center text-slate-900 max-h-[92dvh] overflow-y-auto"
          >
            <div className="flex items-center justify-center gap-3 [@media(max-height:460px)]:gap-2">
              <div className="inline-flex items-center justify-center w-14 h-14 sm:w-16 sm:h-16 [@media(max-height:460px)]:w-11 [@media(max-height:460px)]:h-11 rounded-2xl bg-gradient-to-br from-orange-100 to-sky-100 border border-orange-200/70 animate-float-slow shrink-0">
                <CharacterPreview character={equippedChar} className="w-11 h-11 sm:w-13 sm:h-13" />
              </div>

              <div className="text-left">
                <p className="text-xs font-bold text-orange-600">
                  Welcome back, {saveData.playerName}
                </p>
                <h1 className="font-display text-2xl sm:text-4xl [@media(max-height:460px)]:text-2xl font-bold tracking-tight text-slate-900 leading-none">
                  Sunny Dash
                </h1>
                <p className="mt-1 text-xs text-slate-600">
                  {equippedChar.name} · {equippedWorld.name}
                </p>
              </div>
            </div>

            <div className="mt-3.5 [@media(max-height:460px)]:mt-2 flex flex-wrap items-center justify-center gap-2 text-xs font-bold">
              <span className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-1 text-amber-900 tabular-nums">
                Points: {saveData.pointsBalance.toLocaleString()}
              </span>
              <span className="rounded-xl bg-slate-100 border border-slate-200 px-3 py-1 text-slate-700 tabular-nums">
                Best: {saveData.highScore.toLocaleString()}
              </span>
              <span className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-1 text-emerald-800 tabular-nums">
                Missions: {calendarCompletedCount}/{TOTAL_CALENDAR_DAYS} (Day {unlockedMissionDay})
              </span>
            </div>

            <button
              type="button"
              onClick={handleStart}
              className="mt-4 [@media(max-height:460px)]:mt-2.5 w-full min-h-[48px] sm:min-h-[52px] rounded-2xl bg-orange-500 hover:bg-orange-600 active:scale-[0.98] px-6 py-2.5 font-display text-lg font-bold text-white shadow-md shadow-orange-500/25 transition-all cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
            >
              Play Adventure
            </button>

            {/* Hub Menu Buttons */}
            <div className="mt-3 grid grid-cols-3 sm:grid-cols-5 gap-2">
              <button
                type="button"
                onClick={() => setMenuTab('shop')}
                className="min-h-[42px] rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 px-2 py-1.5 text-xs font-bold text-sky-900 transition-all cursor-pointer"
              >
                Shop
              </button>
              <button
                type="button"
                onClick={() => setMenuTab('worlds')}
                className="min-h-[42px] rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-2 py-1.5 text-xs font-bold text-emerald-900 transition-all cursor-pointer"
              >
                Worlds
              </button>
              <button
                type="button"
                onClick={() => setMenuTab('missions')}
                className="relative min-h-[42px] rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 px-2 py-1.5 text-xs font-bold text-amber-900 transition-all cursor-pointer"
              >
                Missions
                {unclaimedReadyCount > 0 && (
                  <span className="ml-1 inline-flex items-center justify-center rounded-md bg-emerald-500 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                    {unclaimedReadyCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setMenuTab('achievements')}
                className="min-h-[42px] rounded-xl bg-purple-50 hover:bg-purple-100 border border-purple-200 px-2 py-1.5 text-xs font-bold text-purple-900 transition-all cursor-pointer"
              >
                Trophies
              </button>
              <button
                type="button"
                onClick={() => setMenuTab('profile')}
                className="col-span-2 sm:col-span-1 min-h-[42px] rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 px-2 py-1.5 text-xs font-bold text-slate-800 transition-all cursor-pointer"
              >
                Profile
              </button>
            </div>

            <div className="mt-3.5 pt-3 border-t border-slate-200/80 text-xs text-slate-500 space-y-0.5 [@media(max-height:460px)]:hidden">
              <p>Tap anywhere to Jump & Double Jump · Every coin is worth 1 pt (2 pts with 2x!)</p>
              <p>Space / Up / W: Jump · Down / S: Fast Fall · B: Music · F: Fullscreen</p>
            </div>
          </div>
        </div>
      )}

      {/* Pause Overlay */}
      {hud.status === 'PAUSED' && menuTab === 'none' && !showRotateOverlay && (
        <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/35 backdrop-blur-xs">
          <div
            data-ui-control="true"
            className="w-full max-w-sm rounded-3xl bg-white/95 backdrop-blur-md p-6 sm:p-7 shadow-xl border border-white text-center text-slate-900"
          >
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              Game Paused
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Score: <span className="font-semibold tabular-nums text-slate-900">{hud.score.toLocaleString()}</span> · Coins:{' '}
              <span className="font-semibold tabular-nums text-amber-600">{hud.coins}</span>
            </p>

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handleTogglePause}
                className="w-full min-h-[48px] rounded-2xl bg-emerald-500 hover:bg-emerald-600 active:scale-[0.98] px-5 py-2.5 font-display text-base font-bold text-white shadow-md shadow-emerald-500/20 transition-all cursor-pointer whitespace-nowrap"
              >
                Resume Run
              </button>
              <button
                type="button"
                onClick={handleStart}
                className="w-full min-h-[46px] rounded-2xl bg-orange-100 hover:bg-orange-200 active:scale-[0.98] px-5 py-2.5 font-display text-base font-bold text-orange-900 transition-all cursor-pointer whitespace-nowrap"
              >
                Restart Run
              </button>
              <button
                type="button"
                onClick={handleReturnHome}
                className="w-full min-h-[44px] rounded-2xl bg-slate-100 hover:bg-slate-200 active:scale-[0.98] px-5 py-2.5 font-display text-sm font-semibold text-slate-700 transition-all cursor-pointer whitespace-nowrap"
              >
                Home Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Game Over & Restart Overlay */}
      {hud.status === 'GAME_OVER' && menuTab === 'none' && !showRotateOverlay && (
        <div className="absolute inset-0 z-30 flex items-center justify-center p-3 sm:p-4 bg-slate-950/35 backdrop-blur-xs">
          <div
            data-ui-control="true"
            data-scrollable="true"
            className="scrollable-panel w-full max-w-md [@media(max-height:460px)]:max-w-xl rounded-3xl bg-white/95 backdrop-blur-md p-5 sm:p-6 [@media(max-height:460px)]:p-4 shadow-xl border border-white text-center text-slate-900 max-h-[92dvh] overflow-y-auto"
          >
            {hud.isNewBest ? (
              <p className="font-display text-sm font-bold tracking-wide text-amber-600">
                New High Score!
              </p>
            ) : (
              <p className="text-sm font-semibold text-slate-500 [@media(max-height:460px)]:hidden">
                Great run in {equippedWorld.name}!
              </p>
            )}

            <h2 className="mt-0.5 font-display text-2xl sm:text-4xl [@media(max-height:460px)]:text-2xl font-bold text-slate-900">
              Game Over
            </h2>

            <div className="mt-4 [@media(max-height:460px)]:mt-2.5 grid grid-cols-2 [@media(max-height:460px)]:grid-cols-4 gap-2.5 text-left">
              <div className="rounded-2xl bg-slate-50 p-3 border border-slate-200/70">
                <div className="text-xs font-semibold text-slate-500">Final Score</div>
                <div className="mt-0.5 font-display text-xl font-bold tabular-nums text-slate-900">
                  {hud.score.toLocaleString()}
                </div>
              </div>

              <div className="rounded-2xl bg-amber-50/80 p-3 border border-amber-200/70">
                <div className="text-xs font-semibold text-amber-700">Points Earned</div>
                <div className="mt-0.5 font-display text-xl font-bold tabular-nums text-emerald-700">
                  +{(lastRunSummary?.pointsEarned ?? hud.score).toLocaleString()}
                </div>
              </div>

              <div className="rounded-2xl bg-slate-50 p-3 border border-slate-200/70">
                <div className="text-xs font-semibold text-slate-500">Coins ({hud.coinPoints} pts)</div>
                <div className="mt-0.5 flex items-center gap-1.5 font-display text-lg font-bold tabular-nums text-amber-600">
                  <CoinIcon className="w-5 h-5" />
                  <span>{hud.coins}</span>
                </div>
              </div>

              <div className="rounded-2xl bg-slate-50 p-3 border border-slate-200/70">
                <div className="text-xs font-semibold text-slate-500">High Score</div>
                <div className="mt-0.5 font-display text-lg font-bold tabular-nums text-slate-800">
                  {hud.highScore.toLocaleString()}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleStart}
              className="mt-4 w-full min-h-[48px] sm:min-h-[52px] inline-flex items-center justify-center gap-2 rounded-2xl bg-orange-500 hover:bg-orange-600 active:scale-[0.98] px-6 py-2.5 font-display text-lg font-bold text-white shadow-md shadow-orange-500/25 transition-all cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
            >
              <RestartIcon className="w-5 h-5" />
              <span>Play Again</span>
            </button>

            <div className="mt-2.5 grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setMenuTab('shop')}
                className="min-h-[42px] rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 px-3 py-1.5 text-xs sm:text-sm font-bold text-sky-900 transition-all cursor-pointer"
              >
                Shop
              </button>
              <button
                type="button"
                onClick={() => setMenuTab('missions')}
                className="min-h-[42px] rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 px-3 py-1.5 text-xs sm:text-sm font-bold text-amber-900 transition-all cursor-pointer"
              >
                Missions
              </button>
              <button
                type="button"
                onClick={handleReturnHome}
                className="min-h-[42px] rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 px-3 py-1.5 text-xs sm:text-sm font-bold text-slate-700 transition-all cursor-pointer"
              >
                Home Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hub Menus Modal (Shop, Worlds, 30-Day Missions Calendar, Achievements, Profile) */}
      <GameMenus
        activeTab={menuTab}
        saveData={saveData}
        nowMs={nowMs}
        onChangeTab={setMenuTab}
        onClose={() => setMenuTab('none')}
        onBuyOrSelectCharacter={handleBuyOrSelectCharacter}
        onBuyPowerUp={handleBuyPowerUp}
        onBuyOrSelectWorld={handleBuyOrSelectWorld}
        onClaimMissionReward={handleClaimMissionReward}
        onUpdatePlayerName={handleUpdatePlayerName}
        onResetAllData={handleResetAllData}
      />

      {/* Landscape-First Rotate Device Prompt with Graceful Fallback */}
      {showRotateOverlay && (
        <div
          data-ui-control="true"
          className="absolute inset-0 z-50 flex items-center justify-center p-5 bg-slate-950/65 backdrop-blur-sm"
        >
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 sm:p-7 shadow-2xl border border-white text-center text-slate-900">
            <div className="mx-auto mb-4 inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-sky-100 text-sky-600 animate-rotate-device">
              <RotatePhoneIcon className="w-10 h-10" />
            </div>

            <h2 className="font-display text-2xl font-bold text-slate-900">
              Rotate to Landscape
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Sunny Dash is designed for landscape mode so you can see incoming obstacles and coin arcs sooner.
            </p>

            {orientationFallbackNote && (
              <p className="mt-3 rounded-xl bg-amber-50 border border-amber-200/80 px-3 py-2 text-xs text-amber-800">
                {orientationFallbackNote}
              </p>
            )}

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => void requestLandscapeFullscreen(true)}
                className="w-full min-h-[48px] rounded-2xl bg-orange-500 hover:bg-orange-600 active:scale-[0.98] px-5 py-2.5 font-display text-base font-bold text-white shadow-md shadow-orange-500/20 transition-all cursor-pointer whitespace-nowrap"
              >
                Switch to Fullscreen Landscape
              </button>

              <button
                type="button"
                onClick={() => {
                  soundRef.current?.unlock();
                  setDismissedPortrait(true);
                }}
                className="w-full min-h-[44px] rounded-2xl bg-slate-100 hover:bg-slate-200 active:scale-[0.98] px-5 py-2.5 text-sm font-semibold text-slate-700 transition-all cursor-pointer whitespace-nowrap"
              >
                Play in Portrait Anyway
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
