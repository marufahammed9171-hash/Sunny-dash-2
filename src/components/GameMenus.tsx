import React, { useEffect, useState } from 'react';
import { ACHIEVEMENTS, CHARACTERS, POWER_UPS, WORLDS, getCharacterDef, getWorldDef } from '../game/catalog';
import { formatRemainingCountdown, getCharacterUnlockTimestamp } from '../game/storage';
import { CharacterDef, CharacterId, MenuTab, PowerUpKind, SaveData, WorldId } from '../game/types';

export function CharacterPreview({
  character,
  className = 'w-14 h-14',
}: {
  character: CharacterDef;
  className?: string;
}) {
  const { species, furPrimary, furSecondary, furCream, earInner, scarfPrimary, scarfSecondary } = character;

  if (species === 'ninja') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <path d="M11 26 Q4 21 2 27 L10 31 Z" fill={scarfSecondary} />
        <path d="M12 22 Q5 14 2 18 L11 25 Z" fill={scarfPrimary} />
        <circle cx="32" cy="34" r="19" fill={furPrimary} />
        <rect x="17" y="25" width="30" height="10" rx="5" fill={furCream} />
        <rect x="16" y="34" width="32" height="15" rx="7" fill={furSecondary} />
        <rect x="13" y="19" width="38" height="7" rx="3.5" fill={scarfPrimary} />
        <rect x="25" y="20" width="14" height="5" rx="2" fill="#CBD5E1" />
        <circle cx="25" cy="30" r="2.7" fill="#0F172A" />
        <circle cx="39" cy="30" r="2.7" fill="#0F172A" />
        <circle cx="25.8" cy="29" r="0.9" fill="#FFFFFF" />
        <circle cx="39.8" cy="29" r="0.9" fill="#FFFFFF" />
      </svg>
    );
  }

  if (species === 'robot') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <line x1="32" y1="16" x2="32" y2="7" stroke="#64748B" strokeWidth="3" strokeLinecap="round" />
        <circle cx="32" cy="6.5" r="4" fill="#22D3EE" />
        <rect x="10" y="28" width="6" height="12" rx="3" fill={scarfPrimary} />
        <rect x="48" y="28" width="6" height="12" rx="3" fill={scarfPrimary} />
        <rect x="14" y="16" width="36" height="32" rx="10" fill={furPrimary} />
        <rect x="18" y="22" width="28" height="19" rx="6" fill="#0F172A" />
        <rect x="22" y="26" width="6" height="9" rx="2.5" fill="#22D3EE" />
        <rect x="36" y="26" width="6" height="9" rx="2.5" fill="#22D3EE" />
        <rect x="24" y="27.5" width="2" height="2.5" fill="#FFFFFF" />
        <rect x="38" y="27.5" width="2" height="2.5" fill="#FFFFFF" />
        <rect x="20" y="48" width="24" height="7" rx="3.5" fill={furSecondary} />
        <circle cx="32" cy="51.5" r="2.6" fill="#22D3EE" />
      </svg>
    );
  }

  if (species === 'panda') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <circle cx="17" cy="17" r="8" fill={furSecondary} />
        <circle cx="47" cy="17" r="8" fill={furSecondary} />
        <ellipse cx="32" cy="34" rx="20" ry="17" fill={furPrimary} />
        <ellipse cx="23" cy="31" rx="5.5" ry="6.5" transform="rotate(-14 23 31)" fill={furSecondary} />
        <ellipse cx="41" cy="31" rx="5.5" ry="6.5" transform="rotate(14 41 31)" fill={furSecondary} />
        <circle cx="23.5" cy="30" r="2.4" fill="#FFFFFF" />
        <circle cx="40.5" cy="30" r="2.4" fill="#FFFFFF" />
        <circle cx="24" cy="30" r="1.1" fill="#0F172A" />
        <circle cx="40" cy="30" r="1.1" fill="#0F172A" />
        <ellipse cx="18" cy="38" rx="3" ry="1.8" fill="#FDA4AF" opacity="0.7" />
        <ellipse cx="46" cy="38" rx="3" ry="1.8" fill="#FDA4AF" opacity="0.7" />
        <ellipse cx="32" cy="37" rx="3.6" ry="2.5" fill="#0F172A" />
        <path d="M29 41 Q32 43.5 35 41" fill="none" stroke="#475569" strokeWidth="1.5" strokeLinecap="round" />
        <rect x="19" y="47" width="26" height="6.5" rx="3.2" fill={scarfPrimary} />
      </svg>
    );
  }

  if (species === 'dragon') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <polygon points="18,20 13,6 25,15" fill={furCream} />
        <polygon points="46,20 51,6 39,15" fill={furCream} />
        <path d="M12 36 L4 24 L16 28 Z" fill={scarfPrimary} />
        <path d="M52 36 L60 24 L48 28 Z" fill={scarfPrimary} />
        <ellipse cx="32" cy="34" rx="19" ry="16" fill={furPrimary} />
        <ellipse cx="32" cy="41" rx="12" ry="9" fill={furCream} />
        <circle cx="24" cy="30" r="3.4" fill="#FDE047" />
        <circle cx="40" cy="30" r="3.4" fill="#FDE047" />
        <ellipse cx="24" cy="30" rx="1.4" ry="2.6" fill="#064E3B" />
        <ellipse cx="40" cy="30" rx="1.4" ry="2.6" fill="#064E3B" />
        <circle cx="28" cy="37" r="1.6" fill="#064E3B" />
        <circle cx="36" cy="37" r="1.6" fill="#064E3B" />
        <path d="M27 42 Q32 45 37 42" fill="none" stroke="#064E3B" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }

  if (species === 'astronaut') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <line x1="20" y1="14" x2="17" y2="6" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="17" cy="5.5" r="2.8" fill={scarfPrimary} />
        <circle cx="32" cy="32" r="21" fill={furPrimary} stroke="#CBD5E1" strokeWidth="2.5" />
        <ellipse cx="32" cy="32" rx="15" ry="13.5" fill="#0F172A" />
        <ellipse cx="32" cy="32" rx="13.5" ry="12" fill="#0284C7" opacity="0.35" />
        <circle cx="26" cy="31" r="2.8" fill="#38BDF8" />
        <circle cx="38" cy="31" r="2.8" fill="#38BDF8" />
        <circle cx="26.8" cy="30" r="1" fill="#FFFFFF" />
        <circle cx="38.8" cy="30" r="1" fill="#FFFFFF" />
        <path d="M22 25 Q29 21 36 23" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" opacity="0.8" />
        <rect x="20" y="49" width="24" height="7" rx="3.5" fill={scarfPrimary} />
      </svg>
    );
  }

  if (species === 'wizard') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <circle cx="32" cy="37" r="15" fill="#BAE6FD" />
        <path d="M18 39 Q32 58 46 39 Q38 35 32 36 Q26 35 18 39 Z" fill="#FFFFFF" />
        <circle cx="26" cy="34" r="2.7" fill="#0284C7" />
        <circle cx="38" cy="34" r="2.7" fill="#0284C7" />
        <circle cx="26.8" cy="33" r="1" fill="#FFFFFF" />
        <circle cx="38.8" cy="33" r="1" fill="#FFFFFF" />
        <ellipse cx="32" cy="26" rx="24" ry="5.5" fill={furSecondary} />
        <path d="M18 25 Q25 10 29 4 Q39 13 46 25 Z" fill={furPrimary} />
        <rect x="20" y="21" width="24" height="4" rx="2" fill="#7DD3FC" />
        <circle cx="32" cy="14" r="2.5" fill="#FEF08A" />
      </svg>
    );
  }

  if (species === 'phoenix') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <path d="M26 16 Q18 4 12 10 Q20 16 25 22 Z" fill="#F97316" />
        <path d="M32 15 Q32 2 24 6 Q28 14 30 20 Z" fill="#FDE047" />
        <path d="M38 16 Q46 5 52 11 Q44 17 39 22 Z" fill="#F97316" />
        <ellipse cx="32" cy="34" rx="18" ry="16" fill={furPrimary} />
        <ellipse cx="32" cy="41" rx="11" ry="8" fill={furCream} />
        <circle cx="24" cy="31" r="3" fill="#FEF08A" />
        <circle cx="40" cy="31" r="3" fill="#FEF08A" />
        <circle cx="24" cy="31" r="1.3" fill="#7C2D12" />
        <circle cx="40" cy="31" r="1.3" fill="#7C2D12" />
        <polygon points="27,36 37,36 32,44" fill="#FACC15" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      {/* Scarf tail */}
      <path d="M10 44 Q18 39 24 44 L17 51 Z" fill={scarfSecondary} />
      <path d="M12 43 Q19 38 26 42 L20 49 Z" fill={scarfPrimary} />

      {/* Ears by species */}
      {species === 'bunny' ? (
        <>
          <ellipse cx="22" cy="14" rx="5.2" ry="13" transform="rotate(-12 22 14)" fill={furSecondary} />
          <ellipse cx="22.5" cy="14.5" rx="2.6" ry="8.5" transform="rotate(-12 22.5 14.5)" fill={earInner} />
          <ellipse cx="42" cy="14" rx="5.2" ry="13" transform="rotate(12 42 14)" fill={furPrimary} />
          <ellipse cx="41.5" cy="14.5" rx="2.6" ry="8.5" transform="rotate(12 41.5 14.5)" fill={earInner} />
        </>
      ) : species === 'corgi' ? (
        <>
          <path d="M13 24 Q14 7 26 17 Z" fill={furSecondary} />
          <path d="M51 24 Q50 7 38 17 Z" fill={furPrimary} />
          <path d="M47 22 Q47 12 40 18 Z" fill={earInner} />
        </>
      ) : species === 'cat' ? (
        <>
          <polygon points="14,26 17,9 29,20" fill={furSecondary} />
          <polygon points="50,26 47,9 35,20" fill={furPrimary} />
          <polygon points="46,23 45,13 38,20" fill={earInner} />
        </>
      ) : (
        <>
          <polygon points="14,24 18,7 28,19" fill={furSecondary} />
          <polygon points="50,24 46,7 36,19" fill={furPrimary} />
          <polygon points="46,21 44,11 38,19" fill={earInner} />
        </>
      )}

      {/* Head */}
      <ellipse cx="32" cy="34" rx="19" ry="16" fill={furPrimary} />

      {/* Golden Fox emerald star gem */}
      {species === 'golden_fox' && (
        <>
          <circle cx="32" cy="23.5" r="3.3" fill="#FFFFFF" />
          <circle cx="32" cy="23.5" r="1.9" fill="#10B981" />
        </>
      )}

      {/* Cheek / muzzle cream fur */}
      {species === 'corgi' ? (
        <>
          <path d="M29 19 L35 19 L34 33 L30 33 Z" fill={furCream} />
          <path d="M15 38 Q32 30 49 38 Q46 50 32 50 Q18 50 15 38Z" fill={furCream} />
        </>
      ) : (
        <path d="M15 38 Q32 30 49 38 Q46 50 32 50 Q18 50 15 38Z" fill={furCream} />
      )}

      {/* Scarf collar */}
      <rect x="19" y="45" width="26" height="7" rx="3.5" fill={scarfPrimary} />

      {/* Eyes & rosy cheeks */}
      <circle cx="24" cy="31" r="2.9" fill="#1E293B" />
      <circle cx="40" cy="31" r="2.9" fill="#1E293B" />
      <circle cx="25" cy="29.8" r="1.05" fill="#FFFFFF" />
      <circle cx="41" cy="29.8" r="1.05" fill="#FFFFFF" />
      <ellipse cx="20.5" cy="35" rx="2.6" ry="1.5" fill="#FDA4AF" opacity="0.7" />
      <ellipse cx="43.5" cy="35" rx="2.6" ry="1.5" fill="#FDA4AF" opacity="0.7" />

      {/* Nose & smile */}
      <ellipse cx="32" cy="37" rx="3.3" ry="2.3" fill={species === 'bunny' ? '#F43F5E' : '#291509'} />
      <path d="M29 40.5 Q32 43 35 40.5" fill="none" stroke="#475569" strokeWidth="1.4" strokeLinecap="round" />

      {/* Cat star mark */}
      {species === 'cat' && (
        <circle cx="32" cy="24" r="2" fill="#FACC15" />
      )}
    </svg>
  );
}

export function PowerUpIcon({ kind, className = 'w-5 h-5' }: { kind: PowerUpKind; className?: string }) {
  if (kind === 'magnet') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
        <path d="M6 5v6a6 6 0 0 0 12 0V5" />
        <path d="M6 5h3v6a3 3 0 0 0 6 0V5h3" />
      </svg>
    );
  }
  if (kind === 'shield') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
      </svg>
    );
  }
  if (kind === 'double_coins') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <text x="12" y="15.5" textAnchor="middle" fontSize="9.5" fontWeight="bold" fill="currentColor" stroke="none">
          2x
        </text>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
  );
}

function LockIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect x="3" y="11" width="18" height="11" rx="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

function CheckIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function CloseIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

function CoinBadgeIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="#F59E0B" />
      <circle cx="12" cy="12" r="7.5" fill="#FACC15" />
      <rect x="11" y="7.5" width="2" height="9" rx="1" fill="#FEF9C3" />
    </svg>
  );
}

interface GameMenusProps {
  activeTab: MenuTab;
  saveData: SaveData;
  nowMs: number;
  onChangeTab: (tab: MenuTab) => void;
  onClose: () => void;
  onBuyOrSelectCharacter: (id: CharacterId) => void;
  onBuyPowerUp: (kind: PowerUpKind) => void;
  onBuyOrSelectWorld: (id: WorldId) => void;
  onUpdatePlayerName: (name: string) => void;
  onResetAllData: () => void;
}

const TABS: { id: Exclude<MenuTab, 'none'>; label: string }[] = [
  { id: 'shop', label: 'Shop' },
  { id: 'worlds', label: 'Worlds' },
  { id: 'missions', label: 'Missions' },
  { id: 'achievements', label: 'Achievements' },
  { id: 'profile', label: 'Profile' },
];

export const GameMenus: React.FC<GameMenusProps> = ({
  activeTab,
  saveData,
  nowMs,
  onChangeTab,
  onClose,
  onBuyOrSelectCharacter,
  onBuyPowerUp,
  onBuyOrSelectWorld,
  onUpdatePlayerName,
  onResetAllData,
}) => {
  const [shopSection, setShopSection] = useState<'characters' | 'powerups'>('characters');
  const [nameInput, setNameInput] = useState(saveData.playerName);
  const [nameSavedFlash, setNameSavedFlash] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setNameInput(saveData.playerName);
  }, [saveData.playerName]);

  useEffect(() => {
    if (activeTab !== 'profile') {
      setConfirmReset(false);
    }
  }, [activeTab]);

  if (activeTab === 'none') return null;

  const equippedChar = getCharacterDef(saveData.selectedCharacter);
  const equippedWorld = getWorldDef(saveData.selectedWorld);

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameInput.trim().slice(0, 18) || 'Explorer';
    onUpdatePlayerName(cleaned);
    setNameInput(cleaned);
    setNameSavedFlash(true);
    window.setTimeout(() => setNameSavedFlash(false), 1600);
  };

  return (
    <div
      data-ui-control="true"
      className="fixed inset-0 z-40 flex items-center justify-center p-2.5 sm:p-4 bg-slate-950/50 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-3xl max-h-[92dvh] flex flex-col rounded-3xl bg-white shadow-2xl border border-white/80 overflow-hidden text-slate-900">
        {/* Sticky Header + Navigation */}
        <div className="shrink-0 bg-gradient-to-r from-sky-50 via-white to-amber-50 border-b border-slate-200/80 px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
                Sunny Dash Hub
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex items-center gap-1.5 rounded-xl bg-amber-100/90 border border-amber-200 px-3 py-1.5 text-amber-900">
                <CoinBadgeIcon className="w-4 h-4 shrink-0" />
                <span className="font-display text-sm sm:text-base font-bold tabular-nums">
                  {saveData.pointsBalance.toLocaleString()} pts
                </span>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close menu"
                className="flex items-center justify-center w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-700 transition-all cursor-pointer"
              >
                <CloseIcon className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Tab Bar */}
          <nav className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-0.5" aria-label="Menu sections">
            {TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              const badgeCount =
                tab.id === 'missions'
                  ? saveData.dailyMissions.filter((m) => m.completed).length
                  : tab.id === 'achievements'
                  ? saveData.unlockedAchievements.length
                  : null;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onChangeTab(tab.id)}
                  className={`shrink-0 inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-orange-500 text-white shadow-sm shadow-orange-500/25'
                      : 'bg-white/80 hover:bg-slate-100 text-slate-700 border border-slate-200/80'
                  }`}
                >
                  <span>{tab.label}</span>
                  {badgeCount !== null && (
                    <span
                      className={`text-[11px] px-1.5 py-0.5 rounded-md tabular-nums ${
                        isActive ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {tab.id === 'missions' ? `${badgeCount}/3` : `${badgeCount}/${ACHIEVEMENTS.length}`}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Scrollable Body */}
        <div
          data-scrollable="true"
          className="scrollable-panel flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-50/60"
        >
          {/* SHOP TAB */}
          {activeTab === 'shop' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex rounded-xl bg-slate-200/75 p-1">
                  <button
                    type="button"
                    onClick={() => setShopSection('characters')}
                    className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                      shopSection === 'characters'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Characters ({saveData.unlockedCharacters.length}/{CHARACTERS.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setShopSection('powerups')}
                    className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                      shopSection === 'powerups'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Power-Ups
                  </button>
                </div>

                <p className="text-xs text-slate-500">
                  Every coin = 1 pt · Earn points from runs, missions & achievements
                </p>
              </div>

              {shopSection === 'characters' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {CHARACTERS.map((char) => {
                    const owned = saveData.unlockedCharacters.includes(char.id);
                    const selected = saveData.selectedCharacter === char.id;
                    const isTimeLocked = typeof char.unlockAfterDays === 'number' && char.unlockAfterDays > 0;
                    const unlockAt = isTimeLocked
                      ? getCharacterUnlockTimestamp(saveData.firstLaunchTimestamp, char.unlockAfterDays as number)
                      : 0;
                    const msRemaining = isTimeLocked ? Math.max(0, unlockAt - nowMs) : 0;
                    const unlockDateLabel = isTimeLocked
                      ? `${new Date(unlockAt).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })} · ${new Date(unlockAt).toLocaleTimeString(undefined, {
                          hour: 'numeric',
                          minute: '2-digit',
                        })}`
                      : '';
                    const canAfford = saveData.pointsBalance >= char.price;

                    return (
                      <div
                        key={char.id}
                        className={`flex flex-col justify-between rounded-2xl p-4 border transition-all ${
                          selected
                            ? 'bg-emerald-50/70 border-emerald-400 shadow-sm'
                            : owned
                            ? 'bg-white border-slate-200 shadow-xs'
                            : isTimeLocked
                            ? 'bg-indigo-50/35 border-indigo-200/80'
                            : 'bg-white/90 border-slate-200/80'
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-sky-50 to-amber-50 border border-slate-200/70 shrink-0">
                              <CharacterPreview character={char} className="w-13 h-13" />
                            </div>
                            {selected ? (
                              <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white">
                                <CheckIcon className="w-3.5 h-3.5" />
                                Equipped
                              </span>
                            ) : owned ? (
                              <span className="inline-flex items-center rounded-lg bg-sky-100 px-2.5 py-1 text-[11px] font-bold text-sky-800">
                                Owned
                              </span>
                            ) : isTimeLocked ? (
                              <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-100 px-2.5 py-1 text-[11px] font-bold text-indigo-800">
                                <LockIcon className="w-3 h-3" />
                                {char.unlockAfterDays}d Lock
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600">
                                <LockIcon className="w-3 h-3" />
                                {char.price} pts
                              </span>
                            )}
                          </div>

                          <h3 className="mt-3 font-display text-base font-bold text-slate-900">
                            {char.name}
                          </h3>
                          <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">
                            {char.description}
                          </p>

                          {!owned && isTimeLocked && (
                            <div className="mt-2.5 rounded-xl bg-white/90 border border-indigo-200/70 px-2.5 py-2 text-left">
                              <div className="text-[11px] font-semibold text-slate-500">
                                Unlocks: <span className="text-slate-800">{unlockDateLabel}</span>
                              </div>
                              <div className="mt-0.5 font-display text-xs font-bold tabular-nums text-indigo-700">
                                {formatRemainingCountdown(msRemaining)} remaining
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="mt-4">
                          {selected ? (
                            <button
                              type="button"
                              disabled
                              className="w-full min-h-[40px] rounded-xl bg-emerald-100 text-emerald-800 text-xs font-bold cursor-default"
                            >
                              Currently Selected
                            </button>
                          ) : owned ? (
                            <button
                              type="button"
                              onClick={() => onBuyOrSelectCharacter(char.id)}
                              className="w-full min-h-[40px] rounded-xl bg-sky-500 hover:bg-sky-600 active:scale-[0.98] text-white text-xs sm:text-sm font-bold transition-all cursor-pointer"
                            >
                              Select Runner
                            </button>
                          ) : isTimeLocked ? (
                            <button
                              type="button"
                              disabled
                              className="w-full min-h-[40px] rounded-xl bg-indigo-100/80 text-indigo-800 text-xs font-bold cursor-not-allowed"
                            >
                              Free Auto-Unlock · Day {char.unlockAfterDays}
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={!canAfford}
                              onClick={() => onBuyOrSelectCharacter(char.id)}
                              className={`w-full min-h-[40px] rounded-xl text-xs sm:text-sm font-bold transition-all ${
                                canAfford
                                  ? 'bg-orange-500 hover:bg-orange-600 active:scale-[0.98] text-white cursor-pointer shadow-xs'
                                  : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                              }`}
                            >
                              {canAfford
                                ? `Unlock · ${char.price} pts`
                                : `Need ${char.price - saveData.pointsBalance} more pts`}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="rounded-2xl bg-sky-50 border border-sky-200/80 px-4 py-2.5 text-xs sm:text-sm text-sky-900">
                    Buy power-up charges to trigger anytime during a run via the quick-use buttons, or collect glowing orbs on the trail!
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {POWER_UPS.map((pu) => {
                      const ownedCount = saveData.powerUpInventory[pu.kind] || 0;
                      const canAfford = saveData.pointsBalance >= pu.price;

                      return (
                        <div
                          key={pu.kind}
                          className="flex flex-col justify-between rounded-2xl bg-white p-4 border border-slate-200 shadow-xs"
                        >
                          <div className="flex items-start gap-3">
                            <div
                              className="flex items-center justify-center w-12 h-12 rounded-2xl shrink-0"
                              style={{ backgroundColor: pu.bgColor, color: pu.color }}
                            >
                              <PowerUpIcon kind={pu.kind} className="w-6 h-6" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <h3 className="font-display text-base font-bold text-slate-900">
                                  {pu.name}
                                </h3>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <span className="rounded-lg bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900 tabular-nums">
                                    {pu.price} pts
                                  </span>
                                  <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700 tabular-nums">
                                    Owned: {ownedCount}
                                  </span>
                                </div>
                              </div>
                              <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                                {pu.description}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => onBuyPowerUp(pu.kind)}
                            className={`mt-4 w-full min-h-[40px] rounded-xl text-xs sm:text-sm font-bold transition-all ${
                              canAfford
                                ? 'bg-orange-500 hover:bg-orange-600 active:scale-[0.98] text-white cursor-pointer'
                                : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            {canAfford
                              ? `Buy +1 Charge · ${pu.price} pts`
                              : `Need ${pu.price - saveData.pointsBalance} more pts`}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* WORLDS TAB */}
          {activeTab === 'worlds' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {WORLDS.map((world) => {
                const unlocked = saveData.unlockedWorlds.includes(world.id);
                const selected = saveData.selectedWorld === world.id;
                const canAfford = saveData.pointsBalance >= world.price;

                return (
                  <div
                    key={world.id}
                    className={`flex flex-col justify-between rounded-2xl overflow-hidden border transition-all ${
                      selected
                        ? 'bg-emerald-50/60 border-emerald-400 shadow-sm'
                        : 'bg-white border-slate-200 shadow-xs'
                    }`}
                  >
                    {/* World Visual Preview Banner */}
                    <div
                      className="relative h-24 w-full overflow-hidden"
                      style={{
                        background: `linear-gradient(180deg, ${world.previewSky} 0%, ${world.previewSky}cc 68%, ${world.previewGround} 68%, ${world.previewGround} 100%)`,
                      }}
                    >
                      <div
                        className="absolute right-4 top-3 w-7 h-7 rounded-full opacity-90"
                        style={{
                          backgroundColor: world.id === 'night' ? '#F8FAFC' : '#FDE047',
                          boxShadow:
                            world.id === 'night'
                              ? '0 0 12px rgba(248,250,252,0.75)'
                              : '0 0 14px rgba(253,224,71,0.8)',
                        }}
                      />
                      <div className="absolute left-3 top-3">
                        {selected ? (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white shadow-xs">
                            <CheckIcon className="w-3.5 h-3.5" />
                            Active World
                          </span>
                        ) : unlocked ? (
                          <span className="inline-flex items-center rounded-lg bg-white/90 px-2.5 py-1 text-[11px] font-bold text-slate-800 shadow-xs">
                            Unlocked
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-900/75 px-2.5 py-1 text-[11px] font-bold text-white">
                            <LockIcon className="w-3 h-3" />
                            {world.price} pts
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between">
                      <div>
                        <h3 className="font-display text-lg font-bold text-slate-900">
                          {world.name}
                        </h3>
                        <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                          {world.subtitle}
                        </p>
                        {!unlocked && (
                          <p className="mt-2 text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200/70 rounded-lg px-2.5 py-1">
                            {world.unlockHint}
                          </p>
                        )}
                      </div>

                      <div className="mt-4">
                        {selected ? (
                          <button
                            type="button"
                            disabled
                            className="w-full min-h-[40px] rounded-xl bg-emerald-100 text-emerald-800 text-xs font-bold cursor-default"
                          >
                            Selected for Next Run
                          </button>
                        ) : unlocked ? (
                          <button
                            type="button"
                            onClick={() => onBuyOrSelectWorld(world.id)}
                            className="w-full min-h-[40px] rounded-xl bg-sky-500 hover:bg-sky-600 active:scale-[0.98] text-white text-xs sm:text-sm font-bold transition-all cursor-pointer"
                          >
                            Play in {world.name}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => onBuyOrSelectWorld(world.id)}
                            className={`w-full min-h-[40px] rounded-xl text-xs sm:text-sm font-bold transition-all ${
                              canAfford
                                ? 'bg-orange-500 hover:bg-orange-600 active:scale-[0.98] text-white cursor-pointer'
                                : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            {canAfford
                              ? `Unlock Now · ${world.price} pts`
                              : `Need ${world.price - saveData.pointsBalance} more pts`}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* DAILY MISSIONS TAB */}
          {activeTab === 'missions' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white p-3.5 border border-slate-200/80">
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900">
                    Daily Missions ({saveData.dailyMissionsDate})
                  </h3>
                  <p className="text-xs text-slate-500">
                    Missions refresh once per calendar day. Rewards are granted automatically upon completion!
                  </p>
                </div>
                <span className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-700">
                  {saveData.dailyMissions.filter((m) => m.completed).length} / 3 Completed
                </span>
              </div>

              {saveData.dailyMissions.map((mission) => {
                const clamped = Math.min(mission.target, mission.progress);
                const pct = Math.min(100, Math.round((clamped / mission.target) * 100));

                return (
                  <div
                    key={mission.id}
                    className={`rounded-2xl p-4 border transition-all ${
                      mission.completed
                        ? 'bg-emerald-50/75 border-emerald-300'
                        : 'bg-white border-slate-200 shadow-xs'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h4 className="font-display text-base font-bold text-slate-900">
                          {mission.title}
                        </h4>
                        <p className="mt-0.5 text-xs font-semibold text-slate-500 tabular-nums">
                          Progress: {clamped} / {mission.target}
                        </p>
                      </div>

                      {mission.completed ? (
                        <span className="shrink-0 inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1 text-xs font-bold text-white">
                          <CheckIcon className="w-3.5 h-3.5" />
                          Earned +{mission.reward} pts
                        </span>
                      ) : (
                        <span className="shrink-0 rounded-xl bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
                          Reward: +{mission.reward} pts
                        </span>
                      )}
                    </div>

                    <div className="mt-3 h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          mission.completed ? 'bg-emerald-500' : 'bg-orange-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* ACHIEVEMENTS TAB */}
          {activeTab === 'achievements' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-2xl bg-white p-3.5 border border-slate-200/80">
                <p className="text-xs sm:text-sm text-slate-600 font-medium">
                  Reach adventure milestones to earn bonus points and trophies.
                </p>
                <span className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-1 text-xs font-bold text-amber-800 shrink-0">
                  {saveData.unlockedAchievements.length} / {ACHIEVEMENTS.length} Unlocked
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {ACHIEVEMENTS.map((ach) => {
                  const unlocked = saveData.unlockedAchievements.includes(ach.id);
                  return (
                    <div
                      key={ach.id}
                      className={`rounded-2xl p-4 border transition-all ${
                        unlocked
                          ? 'bg-amber-50/70 border-amber-300 shadow-xs'
                          : 'bg-white border-slate-200/80 opacity-85'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`flex items-center justify-center w-10 h-10 rounded-xl shrink-0 ${
                              unlocked ? 'bg-amber-400 text-white' : 'bg-slate-100 text-slate-400'
                            }`}
                          >
                            {unlocked ? <CheckIcon className="w-5 h-5" /> : <LockIcon className="w-4 h-4" />}
                          </div>
                          <div>
                            <h4 className="font-display text-base font-bold text-slate-900">
                              {ach.title}
                            </h4>
                            <p className="text-xs text-slate-600 leading-snug">
                              {ach.description}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="mt-3 flex items-center justify-between text-xs font-bold">
                        <span className={unlocked ? 'text-emerald-700' : 'text-slate-500'}>
                          {unlocked ? 'Unlocked' : 'Locked'}
                        </span>
                        <span className="rounded-lg bg-white border border-amber-200/80 px-2.5 py-0.5 text-amber-800">
                          +{ach.reward} pts
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* PROFILE TAB */}
          {activeTab === 'profile' && (
            <div className="space-y-4">
              {/* Player Identity Card */}
              <div className="rounded-2xl bg-white p-4 sm:p-5 border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center gap-4">
                <div className="flex items-center justify-center w-20 h-20 rounded-3xl bg-gradient-to-br from-sky-100 to-orange-100 border border-slate-200 shrink-0">
                  <CharacterPreview character={equippedChar} className="w-16 h-16" />
                </div>

                <div className="flex-1 w-full">
                  <form onSubmit={handleSaveName} className="flex flex-wrap items-center gap-2">
                    <label htmlFor="player-name-input" className="sr-only">
                      Player Name
                    </label>
                    <input
                      id="player-name-input"
                      type="text"
                      maxLength={18}
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      placeholder="Your explorer name"
                      className="flex-1 min-w-[160px] min-h-[40px] rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-sm font-bold text-slate-900 focus:border-orange-500 focus:bg-white focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="min-h-[40px] rounded-xl bg-slate-900 hover:bg-slate-800 px-4 py-1.5 text-xs sm:text-sm font-bold text-white transition-all cursor-pointer"
                    >
                      {nameSavedFlash ? 'Saved!' : 'Save Name'}
                    </button>
                  </form>
                  <p className="mt-2 text-xs text-slate-600">
                    Runner: <span className="font-bold text-slate-900">{equippedChar.name}</span> · World:{' '}
                    <span className="font-bold text-slate-900">{equippedWorld.name}</span>
                  </p>
                </div>
              </div>

              {/* Career Stats */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
                <div className="rounded-2xl bg-white p-3.5 border border-slate-200/80">
                  <div className="text-[11px] font-semibold text-slate-500">Total Points</div>
                  <div className="mt-0.5 font-display text-xl font-bold tabular-nums text-amber-600">
                    {saveData.pointsBalance.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-2xl bg-white p-3.5 border border-slate-200/80">
                  <div className="text-[11px] font-semibold text-slate-500">Best Score</div>
                  <div className="mt-0.5 font-display text-xl font-bold tabular-nums text-slate-900">
                    {saveData.highScore.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-2xl bg-white p-3.5 border border-slate-200/80">
                  <div className="text-[11px] font-semibold text-slate-500">Total Coins</div>
                  <div className="mt-0.5 font-display text-xl font-bold tabular-nums text-amber-600">
                    {saveData.totalCoins.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-2xl bg-white p-3.5 border border-slate-200/80">
                  <div className="text-[11px] font-semibold text-slate-500">Games Played</div>
                  <div className="mt-0.5 font-display text-xl font-bold tabular-nums text-emerald-700">
                    {saveData.gamesPlayed}
                  </div>
                </div>
                <div className="rounded-2xl bg-white p-3.5 border border-slate-200/80">
                  <div className="text-[11px] font-semibold text-slate-500">Characters</div>
                  <div className="mt-0.5 font-display text-lg font-bold tabular-nums text-slate-900">
                    {saveData.unlockedCharacters.length} / {CHARACTERS.length}
                  </div>
                </div>
                <div className="rounded-2xl bg-white p-3.5 border border-slate-200/80">
                  <div className="text-[11px] font-semibold text-slate-500">Worlds</div>
                  <div className="mt-0.5 font-display text-lg font-bold tabular-nums text-slate-900">
                    {saveData.unlockedWorlds.length} / {WORLDS.length}
                  </div>
                </div>
                <div className="rounded-2xl bg-white p-3.5 border border-slate-200/80">
                  <div className="text-[11px] font-semibold text-slate-500">Missions Done</div>
                  <div className="mt-0.5 font-display text-lg font-bold tabular-nums text-slate-900">
                    {saveData.completedMissionsTotal}
                  </div>
                </div>
                <div className="rounded-2xl bg-white p-3.5 border border-slate-200/80">
                  <div className="text-[11px] font-semibold text-slate-500">Achievements</div>
                  <div className="mt-0.5 font-display text-lg font-bold tabular-nums text-slate-900">
                    {saveData.unlockedAchievements.length} / {ACHIEVEMENTS.length}
                  </div>
                </div>
              </div>

              {/* Reset Data with Confirmation */}
              <div className="rounded-2xl bg-rose-50/75 border border-rose-200 p-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h4 className="font-display text-sm font-bold text-rose-950">
                      Reset Saved Progress
                    </h4>
                    <p className="text-xs text-rose-800/85">
                      Your progress is automatically saved in this browser. Resetting clears points, unlocks, missions, and scores.
                    </p>
                  </div>

                  {!confirmReset ? (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="shrink-0 min-h-[40px] rounded-xl bg-white hover:bg-rose-100 border border-rose-300 px-4 py-1.5 text-xs sm:text-sm font-bold text-rose-700 transition-all cursor-pointer"
                    >
                      Reset Data
                    </button>
                  ) : (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onResetAllData();
                          setConfirmReset(false);
                        }}
                        className="min-h-[40px] rounded-xl bg-rose-600 hover:bg-rose-700 px-4 py-1.5 text-xs sm:text-sm font-bold text-white transition-all cursor-pointer"
                      >
                        Confirm Reset
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="min-h-[40px] rounded-xl bg-white hover:bg-slate-100 border border-slate-300 px-3 py-1.5 text-xs sm:text-sm font-semibold text-slate-700 transition-all cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
