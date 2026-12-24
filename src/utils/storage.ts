import { GameHistoryItem, RoomState, Language } from '../types/mafia';
import { getLocaleCode } from './translations';
import { evaluateWinner, isPreGamePhase } from './winCondition';

const HISTORY_KEY = 'mafia_host_games_history_v1';
const SETTINGS_KEY = 'mafia_host_settings_v1';
const ACTIVE_ROOM_KEY = 'mafia_host_active_room_v1';

export interface HostSettings {
  language: Language;
  isSoundMuted: boolean;
  hapticFeedback: boolean;
  defaultTimerSeconds: number;
  defenseTimerSeconds: number;
  defaultViewMode: 'HOST' | 'PLAYER' | 'DUAL';
  showGodGuidance?: boolean;
  autoPlayNightAmbiance?: boolean;
  enableVibration?: boolean;
  defaultDaySpeechTime?: number;
  defaultChallengeTime?: number;
  defaultDefenseTime?: number;
  enableAIAssistant?: boolean;
  enableNightWhisperMode?: boolean;
  enableSoundEffects?: boolean;
  enableAccusationLiveGraph?: boolean;
}

export const defaultSettings: HostSettings = {
  language: 'fa',
  isSoundMuted: false,
  hapticFeedback: true,
  defaultTimerSeconds: 60,
  defenseTimerSeconds: 45,
  defaultViewMode: 'HOST',
  showGodGuidance: true,
  autoPlayNightAmbiance: true,
  enableVibration: true,
  defaultDaySpeechTime: 60,
  defaultChallengeTime: 30,
  defaultDefenseTime: 45,
  enableAIAssistant: true,
  enableNightWhisperMode: false,
  enableSoundEffects: true,
  enableAccusationLiveGraph: true
};

export function getLocalSettings(): HostSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return defaultSettings;
    return { ...defaultSettings, ...JSON.parse(raw) };
  } catch {
    return defaultSettings;
  }
}

export function saveLocalSettings(settings: Partial<HostSettings>): void {
  try {
    const current = getLocalSettings();
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...current, ...settings }));
  } catch (err) {
    console.error('Failed to save settings:', err);
  }
}

export const loadAppSettings = getLocalSettings;
export const saveAppSettings = saveLocalSettings;

export function getLocalGameHistory(): GameHistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item) => item && typeof item === 'object' && Array.isArray(item.players)) : [];
  } catch {
    return [];
  }
}

export const loadGameHistory = getLocalGameHistory;

const gameStart = (room: RoomState): number => room.gameStartedAt || room.createdAt;

/** One entry per played game: the same game keeps its id however often it is saved. */
export const getHistoryEntryId = (room: RoomState): string => `game_${room.roomId}_${gameStart(room)}`;

/** Builds the history entry of a finished game, or null while it is still being played. */
export function buildHistoryEntry(room: RoomState, language: Language): GameHistoryItem | null {
  if (isPreGamePhase(room.phase) || room.players.length === 0) return null;
  const winner = evaluateWinner(room) || (room.phase === 'GAME_OVER' ? 'DRAW' : null);
  if (!winner) return null;

  const startedAt = gameStart(room);
  const endedAt = room.gameEndedAt || Date.now();
  return {
    id: getHistoryEntryId(room),
    roomId: room.roomId,
    scenarioName: room.scenarioId,
    date: new Date(endedAt).toLocaleDateString(getLocaleCode(language), {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }),
    durationMinutes: Math.max(1, Math.round((endedAt - startedAt) / 60000)),
    winner,
    playerCount: room.players.length,
    players: room.players.map(p => ({
      id: p.id,
      name: p.name,
      role: p.role,
      isAlive: p.isAlive,
      avatar: p.avatar,
      seatNumber: p.seatNumber
    })),
    totalAccusations: room.accusations.length,
    accusations: room.accusations,
    nightActions: room.nightActions || [],
    // The announcements of an earlier round at the same table stay out of this entry.
    announcements: (room.announcements || []).filter(a => a.timestamp >= startedAt),
    snapshotJson: JSON.stringify(room)
  };
}

export function saveGameToHistory(item: GameHistoryItem): void {
  const updated = [item, ...getLocalGameHistory().filter(h => h.id !== item.id)].slice(0, 50);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error('Failed to save history to localStorage:', err);
  }
}

export function deleteGameFromHistory(id: string): void {
  const history = getLocalGameHistory();
  const filtered = history.filter(h => h.id !== id);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(filtered));
  } catch (err) {
    console.error('Failed to delete history item:', err);
  }
}

export const deleteGameHistoryEntry = deleteGameFromHistory;

export function exportHistoryAsJson(): string {
  const history = getLocalGameHistory();
  const jsonStr = JSON.stringify(history, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `mafia_host_history_${Date.now()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return jsonStr;
}

export function importHistoryFromJson(jsonStr: string): boolean {
  try {
    const parsed = JSON.parse(jsonStr);
    if (
      Array.isArray(parsed) &&
      parsed.every((item) => item && typeof item === 'object' && typeof item.id === 'string' && Array.isArray(item.players))
    ) {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(parsed));
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function saveActiveRoomLocally(room: RoomState | null): void {
  try {
    if (!room) {
      localStorage.removeItem(ACTIVE_ROOM_KEY);
    } else {
      localStorage.setItem(ACTIVE_ROOM_KEY, JSON.stringify(room));
    }
  } catch {
    // Ignore storage quota
  }
}

export const saveActiveRoomState = saveActiveRoomLocally;

export function getActiveRoomLocally(): RoomState | null {
  try {
    const raw = localStorage.getItem(ACTIVE_ROOM_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * The saved game to continue after a page reload, with its clocks paused.
 * Returns null when there is none, or when what is stored is not a usable game.
 */
export function loadResumableRoom(): RoomState | null {
  const saved = getActiveRoomLocally();
  if (!saved || typeof saved !== 'object' || !saved.roomId || !saved.phase) return null;
  if (!Array.isArray(saved.players) || saved.players.length === 0) return null;
  return {
    ...saved,
    accusations: saved.accusations || [],
    nightActions: saved.nightActions || [],
    votes: saved.votes || [],
    announcements: saved.announcements || [],
    isTimerRunning: false,
    isSpeakerTimerRunning: false
  };
}
