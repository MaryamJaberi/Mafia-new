import { beforeEach, describe, expect, test } from 'vitest';
import { Player, RoomState } from '../src/types/mafia';
import { DEFAULT_SCENARIOS, ROLE_DEFINITIONS } from '../src/utils/scenarios';
import { getCompleteRoleInfo } from '../src/utils/rolesDatabase';
import { evaluateWinner } from '../src/utils/winCondition';
import { applyHostToolAction } from '../src/utils/hostToolActions';
import {
  buildHistoryEntry, deleteGameFromHistory, getLocalGameHistory, loadResumableRoom, saveActiveRoomState, saveGameToHistory,
} from '../src/utils/storage';

const seat = (role: string, i: number, over: Partial<Player> = {}): Player => ({
  id: `p${i}`, name: `P${i}`, avatar: 'x', role, isAlive: true, isConnected: true,
  isReady: true, isHost: false, joinedAt: 1, seatNumber: i + 1, ...over,
} as Player);

const makeRoom = (roles: string[], over: Partial<RoomState> = {}): RoomState => ({
  roomId: 'MAFIA-TEST', scenarioId: 'classic-9', hostToken: 'h', joinToken: 'j', isLobbyLocked: false,
  phase: 'DAY_DISCUSSION', dayNumber: 2, timerSeconds: 60, timerTotal: 60, isTimerRunning: false,
  players: roles.map((r, i) => seat(r, i)), accusations: [], nightActions: [], votes: [], announcements: [],
  createdAt: 1000, updatedAt: 1000, gameStartedAt: 2000, ...over,
});
const kill = (room: RoomState, i: number, cause: Player['eliminationCause'] = 'NIGHT_SHOT') => {
  room.players[i].isAlive = false;
  room.players[i].eliminationCause = cause;
  return room;
};
const C = 'CITIZEN_SIMPLE';

beforeEach(() => {
  const data = new Map<string, string>();
  (globalThis as any).localStorage = {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
});

describe('winner', () => {
  test.each(DEFAULT_SCENARIOS.map((s) => [s.id, s.roles] as const))('%s starts without a winner', (_id, roles) => {
    expect(evaluateWinner(makeRoom(roles as string[]))).toBeNull();
  });
  test.each(DEFAULT_SCENARIOS.map((s) => [s.id, s.roles] as const))('%s: town wins once every opponent is out', (_id, roles) => {
    const room = makeRoom(roles as string[]);
    room.players.forEach((p, i) => { if (ROLE_DEFINITIONS[p.role].affiliation !== 'CITIZEN') kill(room, i); });
    expect(evaluateWinner(room)).toBe('CITIZEN');
  });
  test('mafia wins at parity, not before', () => {
    const room = makeRoom(['GODFATHER', C, C]);
    expect(evaluateWinner(room)).toBeNull();
    expect(evaluateWinner(kill(room, 1))).toBe('MAFIA');
  });
  test('independents', () => {
    expect(evaluateWinner(kill(makeRoom(['JOKER', 'GODFATHER', C, C, C]), 0, 'DAY_VOTE'))).toBe('INDEPENDENT');
    expect(evaluateWinner(kill(makeRoom(['JOKER', 'GODFATHER', C, C, C]), 0))).toBeNull();
    expect(evaluateWinner(makeRoom(['ZODIAC', C]))).toBe('INDEPENDENT');
    expect(evaluateWinner(makeRoom(['ZODIAC', 'GODFATHER']))).toBeNull();
    expect(evaluateWinner(makeRoom(['ZODIAC', C, C, C]))).toBeNull();
  });
  test('nobody wins before the game or at a table without opponents', () => {
    expect(evaluateWinner(makeRoom(['GODFATHER', C], { phase: 'ROLE_DEAL' }))).toBeNull();
    expect(evaluateWinner(makeRoom([C, C, C]))).toBeNull();
  });
});

describe('history', () => {
  test('a running game has no entry; a finished one is stored once', () => {
    const room = makeRoom(['GODFATHER', C, C]);
    expect(buildHistoryEntry(room, 'fa')).toBeNull();
    kill(room, 0);
    saveGameToHistory(buildHistoryEntry(room, 'fa')!);
    room.phase = 'GAME_OVER';
    saveGameToHistory(buildHistoryEntry(room, 'fa')!);
    const stored = getLocalGameHistory();
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ winner: 'CITIZEN', playerCount: 3 });
    deleteGameFromHistory(stored[0].id);
    expect(getLocalGameHistory()).toEqual([]);
  });
  test('ending early is recorded without a winner', () => {
    expect(buildHistoryEntry(makeRoom(['GODFATHER', C, C], { phase: 'GAME_OVER' }), 'en')?.winner).toBe('DRAW');
  });
  test('a second game at the same table is a separate entry', () => {
    const first = buildHistoryEntry(kill(makeRoom(['GODFATHER', C, C]), 0), 'fa')!;
    const second = buildHistoryEntry(kill(makeRoom(['GODFATHER', C, C], { gameStartedAt: 9000 }), 0), 'fa')!;
    expect(first.id).not.toBe(second.id);
  });
});

describe('resume after reload', () => {
  test('brings the game back with paused clocks', () => {
    const room = kill(makeRoom(['GODFATHER', C, C, C], { isTimerRunning: true, isSpeakerTimerRunning: true, dayNumber: 3 }), 1);
    saveActiveRoomState(room);
    expect(loadResumableRoom()).toEqual({ ...room, isTimerRunning: false, isSpeakerTimerRunning: false });
  });
  test.each(['', '{', 'null', '[]', '{"roomId":"X","phase":"NIGHT","players":[]}'])('ignores unusable data %s', (raw) => {
    localStorage.setItem('mafia_host_active_room_v1', raw);
    expect(loadResumableRoom()).toBeNull();
  });
});

describe('host tools without a server', () => {
  test('recovery clears clocks and defense but keeps players and roles', () => {
    const room = makeRoom(['GODFATHER', C, C], { isTimerRunning: true, isSpeakerTimerRunning: true });
    room.players[1].inDefense = true;
    const roles = room.players.map((p) => p.role);
    expect(applyHostToolAction(room, 'EMERGENCY_UNSTICK_RECOVERY', {}, true)).toBe(true);
    expect(room).toMatchObject({ isTimerRunning: false, isSpeakerTimerRunning: false, timerSeconds: 60 });
    expect(room.players.some((p) => p.inDefense)).toBe(false);
    expect(room.players.map((p) => p.role)).toEqual(roles);
  });
  test('players, meeting link and simulated accusations', () => {
    const room = makeRoom(['GODFATHER', C, C]);
    kill(room, 2);
    applyHostToolAction(room, 'SIMULATE_DAY_ACCUSATIONS', {}, true);
    expect(room.accusations.length).toBeGreaterThan(0);
    expect(room.accusations.every((a) => a.accuserId !== a.targetId && a.targetId !== 'p2')).toBe(true);
    applyHostToolAction(room, 'UPDATE_MEETING_LINK', { meetingUrl: 'https://example.org/x' }, true);
    expect(room.meetingUrl).toBe('https://example.org/x');
    applyHostToolAction(room, 'SET_PLAYERS', { players: [seat(C, 0)] }, true);
    expect(room.players).toHaveLength(1);
    expect(applyHostToolAction(room, 'SET_PHASE', {}, true)).toBe(false);
  });
});

test('every role has its own English text, and Persian stays Persian', () => {
  const infos = Object.keys(ROLE_DEFINITIONS).map((id) => getCompleteRoleInfo(id, 'en'));
  expect(new Set(infos.map((r) => r.localizedDescription)).size).toBe(infos.length);
  for (const r of infos) {
    const shown = [r.localizedName, r.localizedDescription, r.counterpartRoleName ?? '', ...r.localizedExceptions,
      ...r.localizedActs.flatMap((a) => [a.title, a.description])].join(' ');
    expect(shown, r.id).not.toMatch(/[\u0600-\u06FF]/);
  }
  expect(getCompleteRoleInfo('HUNTER', 'fa').localizedDescription).toBe(ROLE_DEFINITIONS.HUNTER.descriptionKey);
});
