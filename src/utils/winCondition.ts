import { Player, RoleAffiliation, RoomState } from '../types/mafia';
import { ROLE_DEFINITIONS } from './scenarios';

export type GameWinner = NonNullable<RoomState['winner']>;

const PRE_GAME_PHASES = ['SETUP', 'LOBBY', 'RULES_REVIEW', 'ROLE_DEAL'];
/** Independents that keep the citizens from winning while they are alive. */
const HOSTILE_INDEPENDENTS = ['ZODIAC', 'WEREWOLF', 'JOKER', 'DENTIST', 'JACK_SPARROW'];
/** Independents that win when at most one citizen is left. */
const LAST_DUEL_INDEPENDENTS = ['WEREWOLF', 'ZODIAC', 'JACK_SPARROW'];
/** Independents that kill at night, so one mafia member cannot win a 1v1 against them. */
const SOLO_KILLERS = ['ZODIAC', 'WEREWOLF'];

export const isPreGamePhase = (phase: string): boolean => PRE_GAME_PHASES.includes(phase);

export function getEffectiveAffiliation(p: Player, nostradamusSide?: RoomState['nostradamusSide']): RoleAffiliation {
  if (p.role === 'NOSTRADAMUS' && nostradamusSide) return nostradamusSide;
  return p.customRoleAffiliation || ROLE_DEFINITIONS[p.role]?.affiliation || 'CITIZEN';
}

/**
 * Works out which side has won. Returns null while the game is open, before it starts,
 * and when the host ends it (GAME_OVER) before any side has reached its goal.
 */
export function evaluateWinner(room: RoomState): GameWinner | null {
  if (isPreGamePhase(room.phase) || room.players.length === 0) return null;
  if (room.winner) return room.winner;

  const sideOf = (p: Player) => getEffectiveAffiliation(p, room.nostradamusSide);
  const living = room.players.filter(p => p.isAlive);
  const mafia = living.filter(p => sideOf(p) === 'MAFIA');
  const citizens = living.filter(p => sideOf(p) === 'CITIZEN');
  const independents = living.filter(p => sideOf(p) === 'INDEPENDENT');
  const hasIndependent = (roles: string[]) => independents.some(p => roles.includes(p.role as string));

  const jokerLynched = room.players.some(p => !p.isAlive && p.role === 'JOKER' && p.eliminationCause === 'DAY_VOTE');
  const lastDuelWon = mafia.length === 0 && citizens.length <= 1 && hasIndependent(LAST_DUEL_INDEPENDENTS);
  const dentistWon = hasIndependent(['DENTIST']) && (mafia.length === 0 || living.length <= 3);
  const onlyIndependentsLeft = mafia.length === 0 && citizens.length === 0 && independents.length > 0;
  if (jokerLynched || lastDuelWon || dentistWon || onlyIndependentsLeft) return 'INDEPENDENT';

  const mafiaFacesSoloKiller =
    mafia.length === 1 && citizens.length === 0 && independents.length === 1 && hasIndependent(SOLO_KILLERS);
  if (mafia.length > 0 && !mafiaFacesSoloKiller && mafia.length >= living.length - mafia.length) return 'MAFIA';

  // Citizens can only beat an opponent that was dealt in: a table without one has nothing to win.
  const hadOpponents = room.players.some(p => sideOf(p) !== 'CITIZEN');
  if (hadOpponents && mafia.length === 0 && !hasIndependent(HOSTILE_INDEPENDENTS)) return 'CITIZEN';

  return null;
}
