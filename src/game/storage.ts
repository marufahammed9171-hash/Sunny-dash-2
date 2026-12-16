import {
  CHARACTERS,
  MISSION_30_DAYS,
  MISSION_POOL,
  TOTAL_CALENDAR_DAYS,
  WORLDS,
  getDayMissionDef,
} from './catalog';
import {
  CharacterDef,
  CharacterId,
  DailyMissionState,
  DayMissionDef,
  DayMissionState,
  PowerUpKind,
  SaveData,
  WorldId,
} from './types';

export const MS_PER_DAY = 86_400_000;
const SAVE_STORAGE_KEY = 'sunny_dash_save_v2';
const LEGACY_HIGH_SCORE_KEY = 'sunny_dash_high_score_v1';
const LEGACY_BEST_COINS_KEY = 'sunny_dash_best_coins_v1';

export function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function hashDateKey(dateKey: string): number {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function generateDailyMissions(dateKey: string): DailyMissionState[] {
  const seed = hashDateKey(dateKey);
  return MISSION_POOL.map((slot, idx) => {
    const template = slot[(seed + idx * 7) % slot.length];
    return {
      id: `${dateKey}_${template.id}`,
      title: template.title,
      metric: template.metric,
      target: template.target,
      progress: 0,
      reward: template.reward,
      completed: false,
    };
  });
}

function readLegacyNumber(key: string): number {
  try {
    const val = Number(localStorage.getItem(key));
    return Number.isFinite(val) && val > 0 ? Math.floor(val) : 0;
  } catch {
    return 0;
  }
}

export function createDefaultMissionCalendar(): DayMissionState[] {
  return MISSION_30_DAYS.map((m) => ({
    day: m.day,
    id: m.id,
    progress: 0,
    completed: false,
    claimed: false,
  }));
}

export function createDefaultSaveData(): SaveData {
  const today = getLocalDateKey();
  const legacyHigh = readLegacyNumber(LEGACY_HIGH_SCORE_KEY);
  const legacyCoins = readLegacyNumber(LEGACY_BEST_COINS_KEY);

  return {
    version: 2,
    firstLaunchTimestamp: Date.now(),
    playerName: 'Explorer',
    pointsBalance: 0,
    lifetimePoints: 0,
    xp: 0,
    highScore: legacyHigh,
    bestCoins: legacyCoins,
    totalCoins: legacyCoins,
    gamesPlayed: 0,
    totalObstaclesAvoided: 0,
    totalPowerUpsUsed: 0,
    completedMissionsTotal: 0,
    selectedCharacter: 'fox_classic',
    unlockedCharacters: ['fox_classic'],
    selectedWorld: 'forest',
    unlockedWorlds: ['forest'],
    visitedWorlds: ['forest'],
    powerUpInventory: {
      magnet: 0,
      shield: 0,
      double_coins: 0,
      speed_boost: 0,
    },
    unlockedAchievements: [],
    dailyMissionsDate: today,
    dailyMissions: generateDailyMissions(today),
    missionCalendar: createDefaultMissionCalendar(),
    claimedMissionDays: [],
  };
}

function safeNonNegativeInt(val: unknown, fallback = 0): number {
  if (typeof val !== 'number' || !Number.isFinite(val) || val < 0) return fallback;
  return Math.floor(val);
}

function normalizeMissionCalendar(
  rawCalendar: unknown,
  rawClaimedDays: unknown
): { missionCalendar: DayMissionState[]; claimedMissionDays: number[] } {
  const claimedSet = new Set<number>();
  if (Array.isArray(rawClaimedDays)) {
    for (const d of rawClaimedDays) {
      if (typeof d === 'number' && Number.isInteger(d) && d >= 1 && d <= TOTAL_CALENDAR_DAYS) {
        claimedSet.add(d);
      }
    }
  }

  const byDay = new Map<number, Partial<DayMissionState>>();
  if (Array.isArray(rawCalendar)) {
    for (const entry of rawCalendar) {
      if (entry && typeof entry === 'object' && typeof (entry as DayMissionState).day === 'number') {
        byDay.set((entry as DayMissionState).day, entry as Partial<DayMissionState>);
      }
    }
  }

  const missionCalendar: DayMissionState[] = MISSION_30_DAYS.map((def) => {
    const existing = byDay.get(def.day);
    const rawProg = safeNonNegativeInt(existing?.progress, 0);
    const progress = Math.min(def.target, rawProg);
    const completed = Boolean(existing?.completed) || progress >= def.target;
    const isClaimed = Boolean(existing?.claimed) || claimedSet.has(def.day);
    if (isClaimed) {
      claimedSet.add(def.day);
    }
    return {
      day: def.day,
      id: def.id,
      progress: completed ? def.target : progress,
      completed,
      claimed: isClaimed && completed,
    };
  });

  return {
    missionCalendar,
    claimedMissionDays: Array.from(claimedSet).sort((a, b) => a - b),
  };
}

export function loadSaveData(): SaveData {
  const defaults = createDefaultSaveData();
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) {
      persistSaveData(defaults);
      return defaults;
    }

    const parsed = JSON.parse(raw) as Partial<SaveData> | null;
    if (!parsed || typeof parsed !== 'object') {
      return defaults;
    }

    const validCharIds = new Set<CharacterId>(CHARACTERS.map((c) => c.id));
    const validWorldIds = new Set<WorldId>(WORLDS.map((w) => w.id));

    const unlockedCharacters = Array.isArray(parsed.unlockedCharacters)
      ? Array.from(new Set(parsed.unlockedCharacters.filter((id): id is CharacterId => validCharIds.has(id))))
      : defaults.unlockedCharacters;
    if (!unlockedCharacters.includes('fox_classic')) {
      unlockedCharacters.unshift('fox_classic');
    }

    const selectedCharacter =
      parsed.selectedCharacter && unlockedCharacters.includes(parsed.selectedCharacter)
        ? parsed.selectedCharacter
        : 'fox_classic';

    const unlockedWorlds = Array.isArray(parsed.unlockedWorlds)
      ? Array.from(new Set(parsed.unlockedWorlds.filter((id): id is WorldId => validWorldIds.has(id))))
      : defaults.unlockedWorlds;
    if (!unlockedWorlds.includes('forest')) {
      unlockedWorlds.unshift('forest');
    }

    const selectedWorld =
      parsed.selectedWorld && unlockedWorlds.includes(parsed.selectedWorld)
        ? parsed.selectedWorld
        : 'forest';

    const visitedWorlds = Array.isArray(parsed.visitedWorlds)
      ? Array.from(new Set(parsed.visitedWorlds.filter((id): id is WorldId => validWorldIds.has(id))))
      : ['forest' as WorldId];
    if (!visitedWorlds.includes(selectedWorld)) {
      visitedWorlds.push(selectedWorld);
    }

    const inv = parsed.powerUpInventory || ({} as Partial<Record<PowerUpKind, number>>);
    const powerUpInventory: Record<PowerUpKind, number> = {
      magnet: safeNonNegativeInt(inv.magnet, 0),
      shield: safeNonNegativeInt(inv.shield, 0),
      double_coins: safeNonNegativeInt(inv.double_coins, 0),
      speed_boost: safeNonNegativeInt(inv.speed_boost, 0),
    };

    const today = getLocalDateKey();
    let dailyMissionsDate = typeof parsed.dailyMissionsDate === 'string' ? parsed.dailyMissionsDate : today;
    let dailyMissions = Array.isArray(parsed.dailyMissions) ? parsed.dailyMissions : [];

    const validMissions =
      dailyMissionsDate === today &&
      dailyMissions.length === 3 &&
      dailyMissions.every(
        (m) =>
          m &&
          typeof m.id === 'string' &&
          typeof m.title === 'string' &&
          typeof m.target === 'number' &&
          typeof m.progress === 'number' &&
          typeof m.reward === 'number'
      );

    if (!validMissions) {
      dailyMissionsDate = today;
      dailyMissions = generateDailyMissions(today);
    }

    const unlockedAchievements = Array.isArray(parsed.unlockedAchievements)
      ? Array.from(new Set(parsed.unlockedAchievements.filter((a): a is string => typeof a === 'string')))
      : [];

    const playerName =
      typeof parsed.playerName === 'string' && parsed.playerName.trim().length > 0
        ? parsed.playerName.trim().slice(0, 18)
        : 'Explorer';

    const hasValidLaunchTs =
      typeof parsed.firstLaunchTimestamp === 'number' &&
      Number.isFinite(parsed.firstLaunchTimestamp) &&
      parsed.firstLaunchTimestamp > 0;
    const firstLaunchTimestamp = hasValidLaunchTs
      ? Math.min(parsed.firstLaunchTimestamp as number, Date.now())
      : Date.now();

    const { missionCalendar, claimedMissionDays } = normalizeMissionCalendar(
      parsed.missionCalendar,
      parsed.claimedMissionDays
    );

    const save: SaveData = {
      version: 2,
      firstLaunchTimestamp,
      playerName,
      pointsBalance: safeNonNegativeInt(parsed.pointsBalance, defaults.pointsBalance),
      lifetimePoints: safeNonNegativeInt(parsed.lifetimePoints, defaults.lifetimePoints),
      xp: safeNonNegativeInt(parsed.xp, 0),
      highScore: Math.max(defaults.highScore, safeNonNegativeInt(parsed.highScore, 0)),
      bestCoins: Math.max(defaults.bestCoins, safeNonNegativeInt(parsed.bestCoins, 0)),
      totalCoins: safeNonNegativeInt(parsed.totalCoins, defaults.totalCoins),
      gamesPlayed: safeNonNegativeInt(parsed.gamesPlayed, 0),
      totalObstaclesAvoided: safeNonNegativeInt(parsed.totalObstaclesAvoided, 0),
      totalPowerUpsUsed: safeNonNegativeInt(parsed.totalPowerUpsUsed, 0),
      completedMissionsTotal: safeNonNegativeInt(parsed.completedMissionsTotal, 0),
      selectedCharacter,
      unlockedCharacters,
      selectedWorld,
      unlockedWorlds,
      visitedWorlds,
      powerUpInventory,
      unlockedAchievements,
      dailyMissionsDate,
      dailyMissions,
      missionCalendar,
      claimedMissionDays,
    };

    // Anchor firstLaunchTimestamp immediately for migrated saves so countdown never restarts on reload
    if (!hasValidLaunchTs || !Array.isArray(parsed.missionCalendar)) {
      persistSaveData(save);
    }

    return save;
  } catch {
    return defaults;
  }
}

export function persistSaveData(save: SaveData): void {
  try {
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(save));
    localStorage.setItem(LEGACY_HIGH_SCORE_KEY, String(save.highScore));
    localStorage.setItem(LEGACY_BEST_COINS_KEY, String(save.bestCoins));
  } catch {
    // Ignore storage quota or private mode failures safely
  }
}

export function refreshDailyMissionsIfNeeded(save: SaveData): SaveData {
  const today = getLocalDateKey();
  if (save.dailyMissionsDate === today) return save;
  const updated: SaveData = {
    ...save,
    dailyMissionsDate: today,
    dailyMissions: generateDailyMissions(today),
  };
  persistSaveData(updated);
  return updated;
}

export function resetAllSaveData(): SaveData {
  try {
    localStorage.removeItem(SAVE_STORAGE_KEY);
    localStorage.removeItem(LEGACY_HIGH_SCORE_KEY);
    localStorage.removeItem(LEGACY_BEST_COINS_KEY);
  } catch {
    // Ignore storage errors
  }
  const fresh = createDefaultSaveData();
  fresh.highScore = 0;
  fresh.bestCoins = 0;
  fresh.totalCoins = 0;
  persistSaveData(fresh);
  return fresh;
}

export function getCharacterUnlockTimestamp(
  firstLaunchTimestamp: number,
  unlockAfterDays: number
): number {
  return firstLaunchTimestamp + unlockAfterDays * MS_PER_DAY;
}

export function getUnlockedMissionDay(
  firstLaunchTimestamp: number,
  nowMs = Date.now()
): number {
  const elapsedDays = Math.max(0, Math.floor((nowMs - firstLaunchTimestamp) / MS_PER_DAY));
  return Math.min(TOTAL_CALENDAR_DAYS, elapsedDays + 1);
}

export function getMissionDayUnlockTimestamp(
  firstLaunchTimestamp: number,
  day: number
): number {
  return firstLaunchTimestamp + Math.max(0, day - 1) * MS_PER_DAY;
}

export function getNextMissionUnlockRemainingMs(
  firstLaunchTimestamp: number,
  nowMs = Date.now()
): number {
  const unlockedDay = getUnlockedMissionDay(firstLaunchTimestamp, nowMs);
  if (unlockedDay >= TOTAL_CALENDAR_DAYS) return 0;
  const nextUnlockAt = getMissionDayUnlockTimestamp(firstLaunchTimestamp, unlockedDay + 1);
  return Math.max(0, nextUnlockAt - nowMs);
}

export function claimDayMissionReward(
  save: SaveData,
  day: number,
  nowMs = Date.now()
): { nextSave: SaveData; claimedMission: DayMissionDef | null } {
  const unlockedDay = getUnlockedMissionDay(save.firstLaunchTimestamp, nowMs);
  if (day < 1 || day > unlockedDay) {
    return { nextSave: save, claimedMission: null };
  }
  if (save.claimedMissionDays.includes(day)) {
    return { nextSave: save, claimedMission: null };
  }

  const targetState = save.missionCalendar.find((m) => m.day === day);
  if (!targetState || !targetState.completed || targetState.claimed) {
    return { nextSave: save, claimedMission: null };
  }

  const def = getDayMissionDef(day);
  const nextInventory = { ...save.powerUpInventory };
  if (def.rewardItem) {
    nextInventory[def.rewardItem.kind] =
      (nextInventory[def.rewardItem.kind] || 0) + def.rewardItem.qty;
  }

  const nextCalendar = save.missionCalendar.map((m) =>
    m.day === day ? { ...m, claimed: true } : m
  );

  const nextSave: SaveData = {
    ...save,
    pointsBalance: save.pointsBalance + def.rewardCoins,
    lifetimePoints: save.lifetimePoints + def.rewardCoins,
    xp: (save.xp || 0) + def.rewardXp,
    powerUpInventory: nextInventory,
    missionCalendar: nextCalendar,
    claimedMissionDays: [...save.claimedMissionDays, day].sort((a, b) => a - b),
  };

  return { nextSave, claimedMission: def };
}

export function formatRemainingCountdown(msRemaining: number): string {
  const totalSeconds = Math.max(0, Math.floor(msRemaining / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${days}d ${String(hours).padStart(2, '0')}h ${String(minutes).padStart(2, '0')}m ${String(seconds).padStart(2, '0')}s`;
}

export function formatHourlyCountdown(msRemaining: number): string {
  const totalSeconds = Math.max(0, Math.floor(msRemaining / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${String(hours).padStart(2, '0')}h ${String(minutes).padStart(2, '0')}m ${String(seconds).padStart(2, '0')}s`;
}

export function applyTimeBasedUnlocks(
  save: SaveData,
  nowMs = Date.now()
): { nextSave: SaveData; unlockedNow: CharacterDef[] } {
  const unlockedSet = new Set<CharacterId>(save.unlockedCharacters);
  const unlockedNow: CharacterDef[] = [];

  for (const char of CHARACTERS) {
    if (typeof char.unlockAfterDays === 'number' && char.unlockAfterDays > 0) {
      const unlockAt = getCharacterUnlockTimestamp(save.firstLaunchTimestamp, char.unlockAfterDays);
      if (nowMs >= unlockAt && !unlockedSet.has(char.id)) {
        unlockedSet.add(char.id);
        unlockedNow.push(char);
      }
    }
  }

  if (unlockedNow.length === 0) {
    return { nextSave: save, unlockedNow: [] };
  }

  return {
    nextSave: {
      ...save,
      unlockedCharacters: Array.from(unlockedSet),
    },
    unlockedNow,
  };
}
