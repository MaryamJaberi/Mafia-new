import { GameAnnouncement, Player, RoomState } from '../types/mafia';

const MAX_SIMULATED_ACCUSATIONS = 15;
const ACCUSATIONS_PER_PLAYER = 1.3;

/**
 * Local version of the host-tool actions that used to exist only in server.ts.
 * Changes `room` in place and returns true when it handled the action.
 */
export function applyHostToolAction(
  room: RoomState,
  actionType: string,
  payload: Record<string, unknown>,
  isEn: boolean
): boolean {
  const announce = (title: string, content: string, type: GameAnnouncement['type']) => {
    room.announcements = [
      {
        id: `ann_${actionType.toLowerCase()}_${Date.now()}`,
        title,
        content,
        phase: room.phase,
        dayNumber: room.dayNumber,
        timestamp: Date.now(),
        isPublic: true,
        type
      },
      ...(room.announcements || [])
    ];
  };

  switch (actionType) {
    case 'SET_PLAYERS':
      if (Array.isArray(payload.players)) room.players = payload.players as Player[];
      return true;

    case 'SIMULATE_DAY_ACCUSATIONS': {
      const alive = room.players.filter(p => p.isAlive);
      if (alive.length < 2) return true;
      const count = Math.min(MAX_SIMULATED_ACCUSATIONS, Math.floor(alive.length * ACCUSATIONS_PER_PLAYER));
      for (let i = 0; i < count; i++) {
        const accuser = alive[i % alive.length];
        const others = alive.filter(p => p.id !== accuser.id);
        const target = others[Math.floor(Math.random() * others.length)];
        room.accusations.push({
          id: `acc_sim_${Date.now()}_${i}`,
          accuserId: accuser.id,
          targetId: target.id,
          dayNumber: room.dayNumber || 1,
          timestamp: Date.now() + i * 10
        });
      }
      return true;
    }

    case 'UPDATE_MEETING_LINK':
      room.meetingUrl = (payload.meetingUrl as string) || '';
      room.meetingPlatform = (payload.meetingPlatform as RoomState['meetingPlatform']) || 'jitsi';
      announce(
        isEn ? 'Online meeting link updated' : 'لینک گفتگوی آنلاین به‌روزرسانی شد',
        room.meetingUrl
          ? (isEn ? `The call link (${room.meetingPlatform}) is saved.` : `لینک تماس (${room.meetingPlatform}) ثبت شد.`)
          : (isEn ? 'The call link was removed.' : 'لینک تماس برداشته شد.'),
        'INFO'
      );
      return true;

    case 'EMERGENCY_UNSTICK_RECOVERY':
      room.isTimerRunning = false;
      room.timerSeconds = 60;
      room.timerTotal = 60;
      room.isSpeakerTimerRunning = false;
      room.activeSpeakerId = null;
      room.activeDefensePlayers = [];
      room.currentSpeakerSeat = null;
      room.currentChallengeSpeakerSeat = null;
      room.players.forEach(p => { p.inDefense = false; });
      if (room.votingState) {
        room.votingState.isOpen = false;
        room.votingState.defenseCandidates = [];
      }
      announce(
        isEn ? 'Game state recovered' : 'وضعیت بازی بازیابی شد',
        isEn
          ? 'Timers, open voting and the defense list were cleared. Players and roles did not change.'
          : 'تایمرها، رأی‌گیری باز و فهرست دفاع پاک شدند. بازیکن‌ها و نقش‌ها تغییری نکردند.',
        'WARNING'
      );
      return true;

    default:
      return false;
  }
}
