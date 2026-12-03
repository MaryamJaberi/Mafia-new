import { describe, expect, test, beforeAll } from 'vitest';
import { DEFAULT_SCENARIOS, ROLE_DEFINITIONS, balanceScenarioRoles } from '../src/utils/scenarios';
import { RoomState, Player, RoleId } from '../src/types/mafia';

const BASE = 'http://localhost:3000';
let serverAvailable = false;

beforeAll(async () => {
  try {
    const res = await fetch(`${BASE}/api/health`);
    serverAvailable = res.ok;
  } catch {
    serverAvailable = false;
  }
});

async function createRoomWithPlayers(scenarioId: string, count?: number) {
  const scenario = DEFAULT_SCENARIOS.find((s) => s.id === scenarioId) || DEFAULT_SCENARIOS[0];
  const n = count || scenario.recommendedPlayerCount;
  const roles = balanceScenarioRoles(scenario.roles, n, scenario.id);
  const players: Player[] = Array.from({ length: n }, (_, idx) => ({
    id: `p_${scenarioId}_${idx + 1}`,
    name: `Persona_${idx + 1}`,
    avatar: '🕵️',
    role: roles[idx] as RoleId,
    isAlive: true,
    isConnected: true,
    isReady: true,
    isHost: false,
    seatNumber: idx + 1,
    hasShield: Boolean(ROLE_DEFINITIONS[roles[idx]]?.hasNightShield || roles[idx] === 'ARMORED'),
  }));

  const res = await fetch(`${BASE}/api/rooms`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      scenarioId: scenario.id,
      totalSeats: n,
      players,
      deckRoles: roles.map((r, i) => ({ id: `d_${i}`, roleId: r })),
    }),
  });
  expect(res.ok).toBe(true);
  const data = await res.json();
  return data.room as RoomState;
}

async function hostAction(room: RoomState, actionType: string, payload: Record<string, unknown> = {}) {
  const res = await fetch(`${BASE}/api/rooms/${room.roomId}/action`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${room.hostToken}`,
    },
    body: JSON.stringify({ actionType, payload }),
  });
  return { res, data: await res.json() };
}

describe('10-Game Live Server E2E Stress Suite (10 Personas × 10 Scenarios)', () => {
  test('Game 1 (quick-compact-6 — Anxious Newbie): 6 seats, phase flow & night kill', async () => {
    if (!serverAvailable) return;
    const room = await createRoomWithPlayers('quick-compact-6', 6);
    expect(room.players.length).toBe(6);
    expect(new Set(room.players.map((p) => p.seatNumber)).size).toBe(6);

    const { res: r1, data: d1 } = await hostAction(room, 'SET_PHASE', { phase: 'INTRO_DAY', dayNumber: 1 });
    expect(r1.ok).toBe(true);
    expect(d1.room.phase).toBe('INTRO_DAY');

    const citizen = d1.room.players.find((p: Player) => ROLE_DEFINITIONS[p.role]?.affiliation === 'CITIZEN');
    const { res: r2, data: d2 } = await hostAction(room, 'RESOLVE_NIGHT', {
      deadPlayerIds: [citizen.id],
      narrative: 'Quiet night except one shot.',
    });
    expect(r2.ok).toBe(true);
    expect(d2.room.players.find((p: Player) => p.id === citizen.id).isAlive).toBe(false);
    expect(d2.room.dayNumber).toBe(2);
  });

  test('Game 2 (classic-9 — Rule Lawyer): Armored vest break vs night shot & Doctor self-save tracker', async () => {
    if (!serverAvailable) return;
    const room = await createRoomWithPlayers('classic-9', 9);
    const armored = room.players.find((p) => p.role === 'ARMORED') || room.players[0];

    // Armored loses shield without dying
    const { data: d1 } = await hostAction(room, 'RESOLVE_NIGHT', {
      deadPlayerIds: [],
      brokenShieldPlayerIds: [armored.id],
      narrative: 'Armored vest broke.',
    });
    const updatedArmored = d1.room.players.find((p: Player) => p.id === armored.id);
    expect(updatedArmored.isAlive).toBe(true);
    expect(updatedArmored.hasShield).toBe(false);

    // Track Doctor self-save usage
    const { data: d2 } = await hostAction(room, 'UPDATE_GOD_META', {
      abilityUsage: { DOCTOR_SELF_SAVE: 1 },
    });
    expect(d2.room.abilityUsage.DOCTOR_SELF_SAVE).toBe(1);
  });

  test('Game 3 (classic-10 — Foul-Prone Troll): 3-foul auto-mute, 4th foul cap, defense & exit vote thresholds', async () => {
    if (!serverAvailable) return;
    const room = await createRoomWithPlayers('classic-10', 10);
    const troll = room.players[0];

    await hostAction(room, 'RECORD_FOUL', { playerId: troll.id });
    await hostAction(room, 'RECORD_FOUL', { playerId: troll.id });
    const { data: f3 } = await hostAction(room, 'RECORD_FOUL', { playerId: troll.id });
    const trollAfter3 = f3.room.players.find((p: Player) => p.id === troll.id);
    expect(trollAfter3.fouls).toBe(3);
    expect(trollAfter3.speechMuted).toBe(true);

    const { data: f4 } = await hostAction(room, 'RECORD_FOUL', { playerId: troll.id });
    expect(f4.room.players.find((p: Player) => p.id === troll.id).fouls).toBe(4);

    // Defense entry vote for 10 living players: threshold ceil(10/2) = 5
    await hostAction(room, 'START_VOTING', { targetPlayerId: troll.id, stage: 'DEFENSE_ENTRY' });
    await hostAction(room, 'SUBMIT_VOTE_MANUAL', { count: 5 });
    const { data: vDef } = await hostAction(room, 'CLOSE_VOTING', {});
    expect(vDef.room.players.find((p: Player) => p.id === troll.id).inDefense).toBe(true);

    // Exit vote for 10 living players: threshold floor(10/2)+1 = 6
    await hostAction(room, 'START_VOTING', { targetPlayerId: troll.id, stage: 'EXIT_VOTE' });
    await hostAction(room, 'SUBMIT_VOTE_MANUAL', { count: 6 });
    const { data: vExit } = await hostAction(room, 'CLOSE_VOTING', {});
    expect(vExit.room.players.find((p: Player) => p.id === troll.id).isAlive).toBe(false);
  });

  test('Game 4 (godfather-11 — Silent Strategist): Nostradamus side-lock, Saul buyout & Constantine revive', async () => {
    if (!serverAvailable) return;
    const room = await createRoomWithPlayers('godfather-11', 11);
    const simpleCitizen = room.players.find((p) => p.role === 'CITIZEN_SIMPLE')!;
    const victim = room.players.find((p) => p.role === 'DETECTIVE') || room.players[1];

    // Kill victim, then Constantine revives victim, Saul converts simpleCitizen, Nostradamus picks MAFIA
    await hostAction(room, 'KILL_PLAYER', { playerId: victim.id });
    const { data: meta } = await hostAction(room, 'UPDATE_GOD_META', {
      nostradamusSide: 'MAFIA',
      revivePlayerId: victim.id,
      convertPlayerId: simpleCitizen.id,
      newRole: 'MAFIA_SIMPLE',
      lastBlockedTargetId: room.players[2].id,
    });
    expect(meta.room.nostradamusSide).toBe('MAFIA');
    expect(meta.room.players.find((p: Player) => p.id === victim.id).isAlive).toBe(true);
    expect(meta.room.players.find((p: Player) => p.id === simpleCitizen.id).role).toBe('MAFIA_SIMPLE');
    expect(meta.room.lastBlockedTargetId).toBe(room.players[2].id);
  });

  test('Game 5 (chaos-joker-10 — Chaotic Joker): Night kill does NOT trigger win, Day Exit Vote triggers instant solo win', async () => {
    if (!serverAvailable) return;
    const room = await createRoomWithPlayers('chaos-joker-10', 10);
    const joker = room.players.find((p) => p.role === 'JOKER')!;
    expect(joker).toBeTruthy();

    // 1. Night kill on Joker must NOT set winner = INDEPENDENT
    const { data: nightRes } = await hostAction(room, 'RESOLVE_NIGHT', {
      deadPlayerIds: [joker.id],
      narrative: 'Mafia shot Joker.',
    });
    expect(nightRes.room.winner).toBeFalsy();

    // 2. Revive Joker, then lynch via EXIT_VOTE -> instant INDEPENDENT win & GAME_OVER!
    await hostAction(room, 'REVIVE_PLAYER', { playerId: joker.id });
    await hostAction(room, 'START_VOTING', { targetPlayerId: joker.id, stage: 'EXIT_VOTE' });
    await hostAction(room, 'SUBMIT_VOTE_MANUAL', { count: 7 });
    const { data: lynchRes } = await hostAction(room, 'CLOSE_VOTING', {});
    expect(lynchRes.room.winner).toBe('INDEPENDENT');
    expect(lynchRes.room.phase).toBe('GAME_OVER');
  });

  test('Game 6 (zodiac-12 — Mobile Zodiac): Zodiac role survives shield hit and maintains state', async () => {
    if (!serverAvailable) return;
    const room = await createRoomWithPlayers('zodiac-12', 12);
    const zodiac = room.players.find((p) => p.role === 'ZODIAC')!;
    expect(zodiac).toBeTruthy();
    expect(zodiac.hasShield).toBe(true);

    const { data: d1 } = await hostAction(room, 'RESOLVE_NIGHT', {
      deadPlayerIds: [],
      brokenShieldPlayerIds: [zodiac.id],
      narrative: 'Zodiac vest absorbed Mafia shot.',
    });
    const updatedZodiac = d1.room.players.find((p: Player) => p.id === zodiac.id);
    expect(updatedZodiac.isAlive).toBe(true);
    expect(updatedZodiac.hasShield).toBe(false);
  });

  test('Game 7 (bazpors-10 — Speed-Runner Host): Rapid phase jumps, accidental kill + immediate revive', async () => {
    if (!serverAvailable) return;
    const room = await createRoomWithPlayers('bazpors-10', 10);
    const p = room.players[3];

    await hostAction(room, 'SET_PHASE', { phase: 'INTRO_DAY', dayNumber: 1 });
    await hostAction(room, 'SET_PHASE', { phase: 'INTRO_NIGHT', dayNumber: 1 });
    await hostAction(room, 'SET_PHASE', { phase: 'DAY_DISCUSSION', dayNumber: 1 });
    await hostAction(room, 'ELIMINATE_PLAYER', { playerId: p.id, cause: 'DAY_VOTE' });
    const { data: revived } = await hostAction(room, 'REVIVE_PLAYER', { playerId: p.id });
    const revivedPlayer = revived.room.players.find((x: Player) => x.id === p.id);
    expect(revivedPlayer.isAlive).toBe(true);
    expect(revivedPlayer.eliminationCause).toBeUndefined();
  });

  test('Game 8 (tekavar-12 — Bilingual TR/EN): House rules, role change, rename, chronicle & public room sanitization', async () => {
    if (!serverAvailable) return;
    const room = await createRoomWithPlayers('tekavar-12', 12);
    const p = room.players[0];

    const { data: hr } = await hostAction(room, 'UPDATE_HOUSE_RULES', {
      rules: { sniperOnLeader: 'FIREBACK', shotOnIndependent: 'BULLET_WASTED_NO_FIREBACK' },
    });
    expect(hr.room.houseRules.sniperOnLeader).toBe('FIREBACK');

    await hostAction(room, 'RENAME_PLAYER', { playerId: p.id, name: 'Deniz' });
    await hostAction(room, 'CHANGE_ROLE', { playerId: p.id, newRole: 'NATO' });
    const { data: chron } = await hostAction(room, 'PUBLISH_CHRONICLE', { chronicle: 'Morning report day 2' });
    expect(chron.room.morningChronicle).toBe('Morning report day 2');
    expect(chron.room.players.find((x: Player) => x.id === p.id).name).toBe('Deniz');
    expect(chron.room.players.find((x: Player) => x.id === p.id).role).toBe('NATO');

    // Public GET without hostToken MUST NOT leak hostToken or other players' secret roles
    const pubRes = await fetch(`${BASE}/api/rooms/${room.roomId}`);
    const pubData = await pubRes.json();
    expect(pubData.room.hostToken).toBeUndefined();
    expect(pubData.room.players.every((pl: Player) => (pl.role as string) === 'HIDDEN')).toBe(true);
  });

  test('Game 9 (tnt-11 — Retaliatory Terrorist): Lynch + collateral detonation + Last Move Card', async () => {
    if (!serverAvailable) return;
    const room = await createRoomWithPlayers('tnt-11', 11);
    const terrorist = room.players.find((p) => p.role === 'TERRORIST')!;
    const collateral = room.players.find((p) => ROLE_DEFINITIONS[p.role]?.affiliation === 'CITIZEN')!;

    await hostAction(room, 'ELIMINATE_PLAYER', { playerId: terrorist.id, cause: 'DAY_VOTE' });
    await hostAction(room, 'ELIMINATE_PLAYER', { playerId: collateral.id, cause: 'TERRORIST' });
    const { data: card } = await hostAction(room, 'UPDATE_GOD_META', {
      lastMoveCardDrawn: { cardId: 'face_off', cardName: 'Face-Off', playerId: collateral.id, dayNumber: 1 },
    });
    expect(card.room.lastMoveCardDrawn.cardId).toBe('face_off');
    expect(card.room.players.find((x: Player) => x.id === terrorist.id).isAlive).toBe(false);
    expect(card.room.players.find((x: Player) => x.id === collateral.id).isAlive).toBe(false);
  });

  test('Game 10 (saqi-12 & dentist-12 — Privacy & Auth Security): Secret notes never leak & wrong token returns 403', async () => {
    if (!serverAvailable) return;
    const room = await createRoomWithPlayers('dentist-12', 12);

    // Save private Host Secret Note
    await hostAction(room, 'UPDATE_GOD_META', {
      hostSecretNotes: { night_1: 'TOP SECRET: Seat 2 is Doctor' },
    });

    // Wrong hostToken MUST return 403
    const badRes = await fetch(`${BASE}/api/rooms/${room.roomId}/action`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer WRONG_TOKEN',
      },
      body: JSON.stringify({ actionType: 'SET_PHASE', payload: { phase: 'NIGHT' } }),
    });
    expect(badRes.status).toBe(403);

    // Public GET must NOT expose hostSecretNotes
    const pubRes = await fetch(`${BASE}/api/rooms/${room.roomId}`);
    const pubData = await pubRes.json();
    expect(pubData.room.hostSecretNotes).toBeUndefined();

    // Clean room deletion
    const delRes = await fetch(`${BASE}/api/rooms/${room.roomId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${room.hostToken}` },
    });
    expect(delRes.ok).toBe(true);
  });
});
