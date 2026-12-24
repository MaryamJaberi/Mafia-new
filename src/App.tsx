import React, { useEffect, useState, useCallback, useRef } from 'react';
import { 
  GamePhase, Language, RoleId, RoomState, Player, Accusation 
} from './types/mafia';
import { Header } from './components/common/Header';
import { HostConsoleView } from './components/HostConsole/HostConsoleView';
import { PlayerCityScreen } from './components/PlayerView/PlayerCityScreen';
import { QRScannerModal } from './components/PlayerView/QRScannerModal';
import { DualSimulatorView } from './components/DualSimulator/DualSimulatorView';
import { WelcomeChoiceModal } from './components/common/WelcomeChoiceModal';
import { GlobalGodInfoDrawer } from './components/common/GlobalGodInfoDrawer';
import type { ExtendedAppSettings } from './components/common/ComprehensiveSettingsModal';

// Performance Optimization: Lazy-load heavy and secondary modals on demand
const SoundboardModal = React.lazy(() => import('./components/common/SoundboardModal').then(m => ({ default: m.SoundboardModal })));
const GameHistoryModal = React.lazy(() => import('./components/History/GameHistoryModal').then(m => ({ default: m.GameHistoryModal })));
const FlutterExportModal = React.lazy(() => import('./components/FlutterExporter/FlutterExportModal').then(m => ({ default: m.FlutterExportModal })));
const DeckBuilderModal = React.lazy(() => import('./components/HostConsole/DeckBuilderModal').then(m => ({ default: m.DeckBuilderModal })));
const MultiPlayerTestBenchModal = React.lazy(() => import('./components/common/MultiPlayerTestBenchModal').then(m => ({ default: m.MultiPlayerTestBenchModal })));
const RuleSearchModal = React.lazy(() => import('./components/common/RuleSearchModal').then(m => ({ default: m.RuleSearchModal })));
const FullGameTestReportModal = React.lazy(() => import('./components/common/FullGameTestReportModal').then(m => ({ default: m.FullGameTestReportModal })));
const InteractiveMatrixModal = React.lazy(() => import('./components/common/InteractiveMatrixModal').then(m => ({ default: m.InteractiveMatrixModal })));
const AiScenarioBuilderModal = React.lazy(() => import('./components/common/AiScenarioBuilderModal').then(m => ({ default: m.AiScenarioBuilderModal })));
const GameProfileModal = React.lazy(() => import('./components/common/GameProfileModal').then(m => ({ default: m.GameProfileModal })));
const RoleGuideModal = React.lazy(() => import('./components/common/RoleGuideModal').then(m => ({ default: m.RoleGuideModal })));
const PresetScenariosModal = React.lazy(() => import('./components/HostConsole/PresetScenariosModal').then(m => ({ default: m.PresetScenariosModal })));
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { BugReportModal } from './components/common/BugReportModal';
import { OnlineMeetingModal } from './components/common/OnlineMeetingModal';
import { bugTracker } from './utils/bugTracker';
const ComprehensiveSettingsModal = React.lazy(() => import('./components/common/ComprehensiveSettingsModal').then(m => ({ default: m.ComprehensiveSettingsModal })));
const AutomatedQASuiteModal = React.lazy(() => import('./components/common/AutomatedQASuiteModal').then(m => ({ default: m.AutomatedQASuiteModal })));
import { UserStoriesChecklistModal } from './components/common/UserStoriesChecklistModal';
import { AuthProfileModal } from './components/common/AuthProfileModal';
import { GeminiAssistantModal } from './components/common/GeminiAssistantModal';
import { DEFAULT_SCENARIOS, ROLE_DEFINITIONS, balanceScenarioRoles } from './utils/scenarios';
import { DeckRoleItem, Scenario } from './types/mafia';
import { 
  loadAppSettings, saveAppSettings, saveGameToHistory, deleteGameFromHistory,
  buildHistoryEntry, getHistoryEntryId, loadResumableRoom,
  saveActiveRoomState, saveActiveRoomLocally,
  getLocalSettings, saveLocalSettings, defaultSettings
} from './utils/storage';
import { soundEngine } from './utils/audioSynth';
import { evaluateWinner, isPreGamePhase } from './utils/winCondition';
import { applyHostToolAction } from './utils/hostToolActions';
import { translations, isRtlLanguage } from './utils/translations';
import { QrCode, Smartphone, Crown, Sparkles, RefreshCw, AlertCircle } from 'lucide-react';
import { HomeScreen } from './components/HomeScreen';
import { GameCreatorScreen } from './components/HostConsole/GameCreatorScreen';
import { RulesBriefingChecklistModal } from './components/HostConsole/RulesBriefingChecklistModal';
import { GamePhaseStepper } from './components/common/GamePhaseStepper';
import { applyUiTheme, getSavedTheme } from './components/common/ThemeSwitcher';
import { isSuperAdmin, SUPER_ADMIN_EMAIL } from './utils/authPermissions';
import { auth, onAuthStateChanged, User as FirebaseUser } from './lib/firebase';

const IS_STATIC_HOSTING = import.meta.env.VITE_STATIC_HOSTING === 'true';

const hasJoinLink = (): boolean => {
  const params = new URLSearchParams(window.location.search);
  return params.has('join') || params.has('room');
};

const createLocalRoom = (announcement: { title: string; content: string }): RoomState => {
  const now = Date.now();
  return {
    roomId: 'MAFIA-' + Math.random().toString(36).substring(2, 6).toUpperCase(),
    hostToken: 'host_' + now,
    joinToken: Math.random().toString(36).substring(2, 8),
    scenarioId: 'classic-9',
    phase: 'LOBBY',
    dayNumber: 1,
    isTimerRunning: false,
    timerSeconds: 60,
    timerTotal: 60,
    isLobbyLocked: false,
    players: [],
    accusations: [],
    nightActions: [],
    votes: [],
    announcements: [
      {
        id: `ann_${now}`,
        ...announcement,
        phase: 'LOBBY',
        dayNumber: 1,
        timestamp: now,
        isPublic: true,
        type: 'INFO'
      }
    ],
    createdAt: now,
    updatedAt: now
  };
};

const createWelcomeRoom = (language: Language): RoomState => createLocalRoom({
  title: language === 'en' ? 'System is Ready' : 'سیستم آماده به کار است',
  content: language === 'en' ? 'Mafia host table loaded successfully. Players can now connect.' : 'میز گرداننده مافیا با موفقیت بارگذاری شد. بازیکنان می‌توانند متصل شوند.'
});

/** Changes whenever something shown in the history entry of a finished game changes. */
const finishedGameSignature = (room: RoomState): string =>
  JSON.stringify([
    getHistoryEntryId(room),
    room.phase === 'GAME_OVER',
    evaluateWinner(room),
    room.players.map(p => [p.id, p.name, p.role, p.isAlive])
  ]);

export default function App() {
  const [appSettings, setAppSettings] = useState(() => loadAppSettings());
  const [activeScreen, setActiveScreen] = useState<'HOME' | 'GAME_CREATOR' | 'PLAYING'>('HOME');
  const [viewMode, setViewMode] = useState<'HOST' | 'PLAYER' | 'DUAL'>('HOST');
  const [language, setLanguage] = useState<Language>(appSettings.language);
  const [isMuted, setIsMuted] = useState(appSettings.isSoundMuted);
  const [isRulesModalOpen, setIsRulesModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMessage(null), 3200);
  }, []);

  useEffect(() => {
    applyUiTheme(getSavedTheme());
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Super Admin state & permission gating
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
    });
    return () => unsub();
  }, []);

  const isAuthorizedAdmin = isSuperAdmin(currentUser);

  const requireAdminAccess = useCallback((featureName: string, onAllowed: () => void) => {
    if (isSuperAdmin(auth.currentUser)) {
      onAllowed();
    } else {
      setIsAuthProfileOpen(true);
      soundEngine.playTick();
    }
  }, []);

  // Active room: continue the game saved in this browser, or start with an empty local room.
  // A join link belongs to someone else's room, so it does not open the saved game.
  const [room, setRoom] = useState<RoomState>(() =>
    (hasJoinLink() ? null : loadResumableRoom()) || createWelcomeRoom(language)
  );
  const roomRef = useRef(room);
  roomRef.current = room;

  // Keep the saved copy current, so that a reload continues from the last change
  useEffect(() => {
    if (room?.players.length) saveActiveRoomState(room);
  }, [room]);

  // Keep one history entry per finished game. A correction by the host updates or removes it.
  // A finished game restored by a reload was recorded before, and the host may have deleted it since.
  const recordedGameRef = useRef<{ id: string; signature: string } | null>(null);
  const [restoredGameId] = useState(() => (buildHistoryEntry(room, language) ? getHistoryEntryId(room) : null));
  useEffect(() => {
    if (!room || isPreGamePhase(room.phase)) return;
    const id = getHistoryEntryId(room);
    const entry = buildHistoryEntry(room, language);
    const signature = finishedGameSignature(room);
    if (!entry) {
      if (recordedGameRef.current?.id === id) {
        deleteGameFromHistory(id);
        recordedGameRef.current = null;
      }
      return;
    }
    if (recordedGameRef.current?.signature === signature) return;
    const isUnchangedRestore = !recordedGameRef.current && restoredGameId === id;
    recordedGameRef.current = { id, signature };
    if (!isUnchangedRestore) saveGameToHistory(entry);
  }, [room, language, restoredGameId]);

  const [isOnline, setIsOnline] = useState(true);
  const [currentPlayerId, setCurrentPlayerId] = useState<string | null>(null);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const reconnectTimeoutRef = useRef<any>(null);

  // Modals (start with false so the live host console is immediately visible)
  const [isWelcomeChoiceOpen, setIsWelcomeChoiceOpen] = useState(false);
  const [isDeckBuilderOpen, setIsDeckBuilderOpen] = useState(false);
  const [isTestBenchOpen, setIsTestBenchOpen] = useState(false);
  const [isRuleSearchOpen, setIsRuleSearchOpen] = useState(false);
  const [isFullGameReportOpen, setIsFullGameReportOpen] = useState(false);
  const [isSoundboardOpen, setIsSoundboardOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isFlutterExportOpen, setIsFlutterExportOpen] = useState(false);
  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
  const [isMatrixModalOpen, setIsMatrixModalOpen] = useState(false);
  const [activeMatrixScenarioId, setActiveMatrixScenarioId] = useState<string>('classic');
  const [isAiScenarioBuilderOpen, setIsAiScenarioBuilderOpen] = useState(false);
  const [isPresetScenariosOpen, setIsPresetScenariosOpen] = useState(false);
  const [editingScenarioForDeck, setEditingScenarioForDeck] = useState<Scenario | null>(null);
  const [isGameProfileOpen, setIsGameProfileOpen] = useState(false);
  const [isRoleGuideOpen, setIsRoleGuideOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isBugReportOpen, setIsBugReportOpen] = useState(false);
  const [isAutomatedQAOpen, setIsAutomatedQAOpen] = useState(false);
  const [isGlobalGodDrawerOpen, setIsGlobalGodDrawerOpen] = useState(false);
  const [isOnlineMeetingOpen, setIsOnlineMeetingOpen] = useState(false);
  const [isUserStoriesOpen, setIsUserStoriesOpen] = useState(false);
  const [isAuthProfileOpen, setIsAuthProfileOpen] = useState(false);
  const [isGeminiAssistantOpen, setIsGeminiAssistantOpen] = useState(false);
  const [extendedSettings, setExtendedSettings] = useState<ExtendedAppSettings>(() => getLocalSettings() as ExtendedAppSettings);
  const [joinUrlParams, setJoinUrlParams] = useState<{ roomId?: string; token?: string }>({});

  const sseRef = useRef<EventSource | null>(null);

  // Parse URL search parameters on mount (e.g. ?join=MAFIA-123&token=xyz)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const joinRoom = params.get('join') || params.get('room');
    const joinToken = params.get('token');

    if (joinRoom) {
      setActiveScreen('PLAYING');
      setViewMode('PLAYER');
      setJoinUrlParams({ roomId: joinRoom, token: joinToken || '' });
      setIsJoinModalOpen(true);
    }
  }, []);

  // Save settings & sync HTML directionality/language on update
  useEffect(() => {
    const rtl = isRtlLanguage(language);
    document.documentElement.dir = rtl ? 'rtl' : 'ltr';
    document.documentElement.lang = language;
    saveAppSettings({
      language,
      isSoundMuted: isMuted,
      defaultViewMode: viewMode
    });
  }, [language, isMuted, viewMode]);

  // Connect to SSE for real-time room synchronization with resilient auto-reconnect & latency tracking
  const connectToRoomSSE = useCallback((roomId: string, hostTokenOverride?: string, playerIdOverride?: string) => {
    if (sseRef.current) {
      sseRef.current.close();
    }
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
    }

    const params = new URLSearchParams();
    const hToken = hostTokenOverride || room?.hostToken;
    if (hToken) params.set('hostToken', hToken);
    if (playerIdOverride) params.set('playerId', playerIdOverride);
    const qs = params.toString() ? `?${params.toString()}` : '';
    const eventSource = new EventSource(`/api/rooms/${roomId}/events${qs}`);
    sseRef.current = eventSource;

    eventSource.onopen = () => {
      setIsOnline(true);
      setConnectionError(null);
    };

    eventSource.onmessage = (e) => {
      try {
        const updatedRoom = JSON.parse(e.data) as RoomState;
        setRoom(prev => {
          // Monotonic update check: do not overwrite newer local timestamps with delayed packet
          if (prev?.updatedAt && updatedRoom?.updatedAt && updatedRoom.updatedAt < prev.updatedAt) {
            return prev;
          }
          return updatedRoom;
        });
      } catch (err) {
        console.error('Failed to parse SSE event data:', err);
      }
    };

    eventSource.onerror = () => {
      setIsOnline(false);
      // Auto-reconnect with exponential backoff
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = setTimeout(() => {
        if (roomId) {
          connectToRoomSSE(roomId);
        }
      }, 3000);
    };
  }, []);

  // Force Resync: Immediately queries room state and measures ping
  const forceSyncRoom = useCallback(async () => {
    if (!room?.roomId) return;
    setIsSyncing(true);
    const start = performance.now();
    try {
      const res = await fetch(`/api/rooms/${room.roomId}${currentPlayerId ? `?playerId=${currentPlayerId}` : ''}`, {
        headers: room.hostToken ? { 'Authorization': `Bearer ${room.hostToken}` } : {}
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.room) {
          setRoom(data.room);
          saveActiveRoomState(data.room);
          setLatencyMs(Math.round(performance.now() - start));
          setIsOnline(true);
          soundEngine.playTick();
        }
      }
    } catch (err) {
      console.warn('Force sync error:', err);
    } finally {
      setIsSyncing(false);
    }
  }, [room?.roomId, room?.hostToken, currentPlayerId]);

  // Periodic heartbeat & latency ping (every 6 seconds)
  useEffect(() => {
    if (!room?.roomId) return;
    const interval = setInterval(async () => {
      try {
        const t0 = performance.now();
        const res = await fetch(`/api/rooms/${room.roomId}/ping`);
        if (res.ok) {
          setLatencyMs(Math.round(performance.now() - t0));
          setIsOnline(true);
        }
      } catch {
        // Network may be transiently down
      }
    }, 6000);
    return () => clearInterval(interval);
  }, [room?.roomId]);

  // Open a host room on the server, with retries while it boots. The local room stays if there is no server.
  const openServerRoom = useCallback(async () => {
    if (IS_STATIC_HOSTING) return;
    const localRoomId = roomRef.current?.roomId;
    let lastError: unknown = null;

    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const res = await fetch('/api/rooms', {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          body: JSON.stringify({
            hostName: language === 'en' ? 'Game Host' : 'گرداننده مسابقه',
            scenarioId: 'classic-9'
          })
        });

        const contentType = res.headers.get('content-type') || '';
        if (!res.ok || !contentType.includes('application/json')) {
          throw new Error(`Server returned status ${res.status} (${contentType})`);
        }

        const data = await res.json();
        // The host may have started a game while the request was under way: keep that one
        if (roomRef.current?.roomId !== localRoomId || roomRef.current?.players.length) return;
        if (data && data.room) {
          setRoom(data.room);
          setCurrentPlayerId(data.room.players[0]?.id || null);
          connectToRoomSSE(data.room.roomId);
          soundEngine.playGong();
          return;
        }
      } catch (err) {
        lastError = err;
        if (attempt < 3) {
          await new Promise(r => setTimeout(r, 400 * attempt));
        }
      }
    }

    console.warn('Server room creation not available, using the local room:', lastError);
  }, [connectToRoomSSE]);

  // "New game" button: leave the current game and start with an empty room
  const handleCreateNewGame = useCallback(() => {
    saveActiveRoomLocally(null);
    const freshRoom = createWelcomeRoom(language);
    roomRef.current = freshRoom;
    setRoom(freshRoom);
    setCurrentPlayerId(null);
    openServerRoom();
  }, [language, openServerRoom]);

  // Terminate & Delete Running Game (Removes room from server memory and clears local active room)
  const handleDeleteRunningGame = useCallback(async () => {
    if (!room?.roomId) return;
    try {
      await fetch(`/api/rooms/${room.roomId}`, {
        method: 'DELETE',
        headers: room.hostToken ? { 'Authorization': `Bearer ${room.hostToken}` } : {}
      });
    } catch (err) {
      console.warn('Error deleting room from server:', err);
    }

    if (sseRef.current) {
      sseRef.current.close();
      sseRef.current = null;
    }
    saveActiveRoomLocally(null);

    const freshRoom = createLocalRoom({
      title: language === 'en' ? 'Game Terminated & Deleted' : 'مسابقه قبلی لغو و پاک‌سازی شد',
      content: language === 'en' ? 'The in-progress game was deleted.' : 'بازی در حال اجرا با موفقیت حذف و اتاق پاک‌سازی شد.'
    });
    setRoom(freshRoom);
    setActiveScreen('HOME');
    soundEngine.playGong();
  }, [room?.roomId, room?.hostToken, language]);

  // Initial load: with a server, reconnect the restored game or open a room
  useEffect(() => {
    if (!IS_STATIC_HOSTING && roomRef.current.players.length > 0) {
      connectToRoomSSE(roomRef.current.roomId, roomRef.current.hostToken);
    } else {
      openServerRoom();
    }
    return () => {
      if (sseRef.current) sseRef.current.close();
    };
  }, [connectToRoomSSE, openServerRoom]);

  // Room Action Dispatcher (posts to /api/rooms/:roomId/action with Bearer auth + full local fallback)
  const dispatchAction = useCallback(async (actionType: string, payload: Record<string, unknown> = {}) => {
    if (!room) return;

    let appliedOnServer = false;
    try {
      const res = await fetch(`/api/rooms/${room.roomId}/action`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          ...(room.hostToken ? { Authorization: `Bearer ${room.hostToken}` } : {})
        },
        body: JSON.stringify({ actionType, action: actionType, payload })
      });

      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const data = await res.json();
        if (data && data.room) {
          setRoom(data.room);
          saveActiveRoomState(data.room);
          appliedOnServer = true;
        }
      }
    } catch (err) {
      console.warn('Backend action request failed, applying optimistic local state:', err);
    }

    // Human-readable live toast feedback for key host milestones
    const isEnLang = language === 'en';
    const feedbackMap: Record<string, string> = {
      START_GAME: isEnLang ? 'Match started — Intro Day is live!' : 'بازی آغاز شد — روز معارفه شروع شد!',
      DEAL_ROLES: isEnLang ? 'Secret roles dealt to all players!' : 'نقش‌های محرمانه بین همه بازیکنان پخش شد!',
      DISTRIBUTE_ROLES: isEnLang ? 'Secret roles dealt to all players!' : 'نقش‌های محرمانه بین همه بازیکنان پخش شد!',
      RESOLVE_NIGHT: isEnLang ? 'Night resolved — Morning has dawned!' : 'نتایج شب اعمال شد — صبح جدید آغاز شد!',
      CLOSE_VOTING: isEnLang ? 'Voting closed & result recorded.' : 'رأی‌گیری بسته شد و نتیجه ثبت گردید.',
      SHUFFLE_TABLE: isEnLang ? 'Table seats shuffled.' : 'صندلی‌های میز بُر خوردند.',
      RECORD_FOUL: isEnLang ? 'Foul recorded for player.' : 'تخلف بازیکن ثبت شد.',
      UPDATE_HOUSE_RULES: isEnLang ? 'House rules saved.' : 'قوانین توافقی میز ذخیره شد.',
      UPDATE_SCENARIO: isEnLang ? 'Scenario & roles updated.' : 'سناریو و ترکیب نقش‌ها به‌روزرسانی شد.',
      LOCK_LOBBY: payload?.locked
        ? (isEnLang ? 'Lobby locked — no new joins.' : 'لابی قفل شد — ورود جدید بسته است.')
        : (isEnLang ? 'Lobby unlocked for players.' : 'قفل لابی باز شد.'),
      ADD_SINGLE_PLAYER: isEnLang ? 'Player seated at the table.' : 'بازیکن جدید روی صندلی نشست.',
      KICK_PLAYER: isEnLang ? 'Player removed from room.' : 'بازیکن از اتاق خارج شد.',
      RENAME_PLAYER: isEnLang ? 'Player name updated.' : 'نام بازیکن ویرایش شد.',
      CHANGE_ROLE: isEnLang ? 'Player role updated.' : 'نقش بازیکن تغییر کرد.',
      SET_DECK: isEnLang ? 'Custom role deck applied.' : 'ترکیب جدید کارت‌ها روی میز اعمال شد.',
      KILL_PLAYER: isEnLang ? 'Player marked eliminated.' : 'خروج بازیکن ثبت شد.',
      ELIMINATE_PLAYER: isEnLang ? 'Player eliminated from the city.' : 'خروج بازیکن ثبت شد.',
      REVIVE_PLAYER: isEnLang ? 'Player returned to the game.' : 'بازیکن به بازی برگشت.',
      RESET_GAME: isEnLang ? 'Match reset — ready for a new round!' : 'بازی ریست شد — آمادهٔ دور جدید!',
      REVEAL_AND_CONFIRM_ROLE: isEnLang ? 'Role confirmed — seat turned green!' : 'دیدن نقش تأیید شد — وضعیت صندلی سبز شد!',
    };
    if (feedbackMap[actionType]) {
      showToast(feedbackMap[actionType]);
    }

    if (!appliedOnServer) {
      // Fallback local mutations (works offline & on static GitHub Pages)
      setRoom(prev => {
        if (!prev) return null;
        const copy: RoomState = JSON.parse(JSON.stringify(prev));

        if (applyHostToolAction(copy, actionType, payload, isEnLang)) {
          // handled
        } else if (actionType === 'SET_PHASE') {
          const wasPreGame = isPreGamePhase(copy.phase);
          copy.phase = (payload.phase as GamePhase) || copy.phase;
          if (typeof payload.dayNumber === 'number') copy.dayNumber = payload.dayNumber;
          if (wasPreGame && !isPreGamePhase(copy.phase)) copy.gameStartedAt = Date.now();
          if (copy.phase !== 'GAME_OVER') copy.gameEndedAt = undefined;
          else copy.gameEndedAt = copy.gameEndedAt || Date.now();
        } else if (actionType === 'START_GAME') {
          const activeSc = DEFAULT_SCENARIOS.find(s => s.id === copy.scenarioId) || DEFAULT_SCENARIOS[0];
          const minSeats = activeSc.recommendedPlayerCount || activeSc.roles.length || 6;
          if (copy.players.length < minSeats) {
            const needed = minSeats - copy.players.length;
            const startIdx = copy.players.length;
            for (let i = 0; i < needed; i++) {
              const seatNo = startIdx + i + 1;
              copy.players.push({
                id: `placeholder_${Date.now()}_${seatNo}_${Math.random().toString(36).slice(2, 5)}`,
                name: `${isEnLang ? 'Player' : 'بازیکن'} ${seatNo}`,
                avatar: '🕵️‍♂️',
                role: 'CITIZEN_SIMPLE',
                isAlive: true,
                isConnected: true,
                isReady: true,
                isHost: false,
                isBot: true,
                joinedAt: Date.now(),
                seatNumber: seatNo,
                fouls: 0,
                roleRevealedAndConfirmed: false,
              });
            }
            const balanced = balanceScenarioRoles(activeSc.roles, copy.players.length, activeSc.id);
            const shuffledRoles = [...balanced].sort(() => Math.random() - 0.5);
            copy.players = copy.players.map((p, idx) => ({
              ...p,
              role: shuffledRoles[idx] || 'CITIZEN_SIMPLE',
            }));
            copy.rolesDistributed = true;
          }
          copy.phase = 'INTRO_DAY';
          copy.dayNumber = 1;
          copy.gameStartedAt = Date.now();
          copy.players = copy.players.map((p) => {
            const def = ROLE_DEFINITIONS[p.role as string];
            return {
              ...p,
              isAlive: true,
              hasShield: Boolean(def?.hasNightShield || p.role === 'ARMORED'),
            };
          });
        } else if (actionType === 'END_GAME') {
          copy.winner = (payload.winner as any) || 'DRAW';
          copy.phase = 'GAME_OVER';
          copy.gameEndedAt = Date.now();
        } else if (actionType === 'TIMER_CONTROL') {
          copy.timerSeconds = payload.seconds as number;
          copy.timerTotal = payload.total as number;
          copy.isTimerRunning = payload.isRunning as boolean;
        } else if (actionType === 'START_SPEAKER_TIMER') {
          copy.activeSpeakerId = (payload.playerId as string) || null;
          copy.activeSpeakerType = (payload.type as any) || 'SPEECH';
          copy.speakerTimeRemaining = (payload.seconds as number) || 60;
          copy.speakerTimerTotal = (payload.seconds as number) || 60;
          copy.isSpeakerTimerRunning = true;
        } else if (actionType === 'STOP_SPEAKER_TIMER') {
          copy.isSpeakerTimerRunning = false;
        } else if (actionType === 'KILL_PLAYER') {
          const p = copy.players.find(x => x.id === payload.playerId);
          if (p) {
            p.isAlive = false;
            p.eliminationCause = (payload.cause as any) || 'NIGHT_SHOT';
          }
        } else if (actionType === 'REVIVE_PLAYER') {
          const p = copy.players.find(x => x.id === payload.playerId);
          if (p) {
            // Taking back a Joker's exit vote also takes back the Joker's win
            if (p.role === 'JOKER' && p.eliminationCause === 'DAY_VOTE' && copy.winner === 'INDEPENDENT') {
              copy.winner = undefined;
              copy.gameEndedAt = undefined;
              copy.phase = 'DAY_VOTING';
            }
            p.isAlive = true;
            p.eliminationCause = undefined;
          }
        } else if (actionType === 'RECORD_FOUL') {
          const p = copy.players.find(x => x.id === payload.playerId);
          if (p) {
            const nextFouls = Math.min((p.fouls || 0) + 1, 4);
            p.fouls = nextFouls;
            if (nextFouls === 3) p.speechMuted = true;
          }
        } else if (actionType === 'REMOVE_FOUL') {
          const p = copy.players.find(x => x.id === payload.playerId);
          if (p && (p.fouls || 0) > 0) p.fouls = (p.fouls || 0) - 1;
        } else if (actionType === 'MUTE_SPEECH') {
          const p = copy.players.find(x => x.id === payload.playerId);
          if (p) p.speechMuted = payload.speechMuted !== undefined ? Boolean(payload.speechMuted) : !p.speechMuted;
        } else if (actionType === 'SEND_TO_DEFENSE') {
          const p = copy.players.find(x => x.id === payload.playerId);
          if (p) p.inDefense = true;
        } else if (actionType === 'CLEAR_DEFENSE') {
          copy.players.forEach(p => { p.inDefense = false; });
          if (copy.votingState) {
            copy.votingState.defenseCandidates = [];
            copy.votingState.isOpen = false;
          }
        } else if (actionType === 'ELIMINATE_PLAYER') {
          const p = copy.players.find(x => x.id === payload.playerId);
          if (p) {
            p.isAlive = false;
            p.inDefense = false;
            p.eliminationCause = (payload.cause as any) || 'DAY_VOTE';
            if (p.role === 'JOKER' && (!payload.cause || payload.cause === 'DAY_VOTE')) {
              copy.winner = 'INDEPENDENT';
              copy.phase = 'GAME_OVER';
              copy.gameEndedAt = Date.now();
            }
          }
        } else if (actionType === 'START_VOTING') {
          copy.votingState = {
            isOpen: true,
            stage: (payload.stage as 'DEFENSE_ENTRY' | 'EXIT_VOTE') || 'DEFENSE_ENTRY',
            targetPlayerId: (payload.targetPlayerId as string) || null,
            defenseCandidates: copy.votingState?.defenseCandidates || [],
            votes: {},
            manualCount: 0,
          };
        } else if (actionType === 'SUBMIT_VOTE_MANUAL') {
          if (copy.votingState) {
            copy.votingState.manualCount = Number(payload.count || 0);
          }
        } else if (actionType === 'SUBMIT_VOTE') {
          if (copy.votingState && copy.votingState.isOpen) {
            const voterId = (payload.voterId as string) || currentPlayerId || 'local';
            copy.votingState.votes[voterId] = Boolean(payload.voteValue);
          }
        } else if (actionType === 'CLOSE_VOTING') {
          if (copy.votingState) {
            const vs = copy.votingState;
            if (typeof payload.manualCount === 'number') {
              vs.manualCount = payload.manualCount;
            }
            const target = copy.players.find(p => p.id === vs.targetPlayerId);
            const livingCount = copy.players.filter(p => p.isAlive).length;
            const defenseThreshold = Math.ceil(livingCount / 2);
            const exitThreshold = Math.floor(livingCount / 2) + 1;
            let totalYes = Object.values(vs.votes || {}).filter(Boolean).length;
            if (vs.manualCount !== undefined && vs.manualCount > 0) totalYes = vs.manualCount;

            if (vs.stage === 'DEFENSE_ENTRY' && target && totalYes >= defenseThreshold) {
              if (!vs.defenseCandidates.includes(target.id)) vs.defenseCandidates.push(target.id);
              target.inDefense = true;
            } else if (vs.stage === 'EXIT_VOTE' && target && totalYes >= exitThreshold) {
              target.isAlive = false;
              target.inDefense = false;
              target.eliminationCause = 'DAY_VOTE';
              if (target.role === 'JOKER') {
                copy.winner = 'INDEPENDENT';
                copy.phase = 'GAME_OVER';
                copy.gameEndedAt = Date.now();
              }
            }
            vs.isOpen = false;
          }
        } else if (actionType === 'RESOLVE_NIGHT') {
          const deadIds = (payload.deadPlayerIds as string[]) || [];
          const brokenShieldIds = (payload.brokenShieldPlayerIds as string[]) || [];
          const mutedId = (payload.mutedPlayerId as string | null) || null;
          const narrative = (payload.narrative as string) || '';

          copy.players.forEach(p => {
            p.isMuted = false;
            p.inDefense = false;
            if (deadIds.includes(p.id)) {
              p.isAlive = false;
              p.eliminationCause = 'NIGHT_SHOT';
            }
            if (brokenShieldIds.includes(p.id)) {
              p.hasShield = false;
            }
            if (mutedId && p.id === mutedId) {
              p.isMuted = true;
            }
          });
          if (copy.votingState) {
            copy.votingState.defenseCandidates = [];
            copy.votingState.isOpen = false;
          }
          if (narrative) {
            copy.morningChronicle = narrative;
            copy.announcements.unshift({
              id: `ann_night_${Date.now()}`,
              title: `صبح روز ${copy.dayNumber + 1}`,
              content: narrative,
              phase: 'DAY_DISCUSSION',
              dayNumber: copy.dayNumber + 1,
              timestamp: Date.now(),
              isPublic: true,
              type: deadIds.length > 0 ? 'DEATH' : 'INFO',
            });
          }
          copy.dayNumber = (copy.dayNumber || 1) + 1;
          copy.phase = 'DAY_DISCUSSION';
        } else if (actionType === 'RESET_GAME') {
          copy.phase = 'LOBBY';
          copy.dayNumber = 1;
          copy.winner = undefined;
          copy.gameStartedAt = undefined;
          copy.gameEndedAt = undefined;
          copy.morningChronicle = '';
          copy.accusations = [];
          copy.nightActions = [];
          copy.abilityUsage = {};
          copy.lastBlockedTargetId = null;
          copy.nostradamusSide = undefined;
          copy.rolesDistributed = false;
          if (copy.votingState) {
            copy.votingState.defenseCandidates = [];
            copy.votingState.isOpen = false;
            copy.votingState.votes = {};
          }
          copy.players = copy.players.map(p => ({
            ...p,
            isAlive: true,
            inDefense: false,
            isMuted: false,
            fouls: 0,
            roleRevealedAndConfirmed: false,
            eliminationCause: undefined,
            hasShield: Boolean(ROLE_DEFINITIONS[p.role as string]?.hasNightShield || p.role === 'ARMORED'),
          }));
        } else if (actionType === 'UPDATE_GOD_META') {
          if (payload.nostradamusSide !== undefined) copy.nostradamusSide = payload.nostradamusSide as any;
          if (payload.nostradamusScannedIds !== undefined) copy.nostradamusScannedIds = payload.nostradamusScannedIds as string[];
          if (payload.lastMoveCardDrawn !== undefined) copy.lastMoveCardDrawn = payload.lastMoveCardDrawn as any;
          if (payload.abilityUsage !== undefined) copy.abilityUsage = { ...(copy.abilityUsage || {}), ...(payload.abilityUsage as Record<string, number>) };
          if (payload.lastBlockedTargetId !== undefined) copy.lastBlockedTargetId = payload.lastBlockedTargetId as string | null;
          if (payload.pendingKaneDeathPlayerId !== undefined) copy.pendingKaneDeathPlayerId = payload.pendingKaneDeathPlayerId as string | null;
          if (payload.hostSecretNotes !== undefined) copy.hostSecretNotes = { ...(copy.hostSecretNotes || {}), ...(payload.hostSecretNotes as Record<string, string>) };
          if (payload.playerClaim && typeof payload.playerClaim === 'object') {
            const pc = payload.playerClaim as { playerId: string; claim: string };
            const p = copy.players.find(pl => pl.id === pc.playerId);
            if (p) p.roleClaim = pc.claim;
          }
          if (payload.revivePlayerId) {
            const p = copy.players.find(pl => pl.id === payload.revivePlayerId);
            if (p) {
              p.isAlive = true;
              p.eliminationCause = undefined;
            }
          }
          if (payload.convertPlayerId && payload.newRole) {
            const p = copy.players.find(pl => pl.id === payload.convertPlayerId);
            if (p) p.role = payload.newRole as RoleId;
          }
        } else if (actionType === 'SHUFFLE_TABLE') {
          const seats = copy.players.map((_, idx) => idx + 1).sort(() => Math.random() - 0.5);
          copy.players = copy.players.map((p, idx) => ({ ...p, seatNumber: seats[idx] }));
          copy.tableShuffled = true;
        } else if (actionType === 'SET_DECK') {
          if (Array.isArray(payload.deckRoles)) copy.deckRoles = payload.deckRoles as DeckRoleItem[];
        } else if (actionType === 'ADD_ACCUSATION') {
          const newAcc: Accusation = {
            id: `acc_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
            accuserId: payload.accuserId as string,
            targetId: payload.targetId as string,
            dayNumber: copy.dayNumber,
            timestamp: Date.now()
          };
          copy.accusations.push(newAcc);
        } else if (actionType === 'CHANGE_ROLE') {
          const p = copy.players.find(x => x.id === payload.playerId);
          if (p) p.role = (payload.role || payload.newRole) as RoleId;
        } else if (actionType === 'RENAME_PLAYER') {
          const p = copy.players.find(x => x.id === payload.playerId);
          if (p) p.name = (payload.newName || payload.name) as string;
        } else if (actionType === 'KICK_PLAYER') {
          copy.players = copy.players.filter(x => x.id !== payload.playerId);
        } else if (actionType === 'ADD_SINGLE_PLAYER' || actionType === 'ADD_MANUAL_PLAYER') {
          const usedSeats = new Set(copy.players.map(p => p.seatNumber).filter(Boolean));
          let nextSeat = typeof payload.seatNumber === 'number' && !usedSeats.has(payload.seatNumber) ? payload.seatNumber : 1;
          while (usedSeats.has(nextSeat)) nextSeat++;
          const playerName = (payload.name && typeof payload.name === 'string' && payload.name.trim().length > 0)
            ? (payload.name as string).trim().slice(0, 30)
            : `${translations[language]?.seatLabel || 'Player'} ${nextSeat}`;
          const playerRole = (payload.role && typeof payload.role === 'string') ? payload.role : 'CITIZEN_SIMPLE';
          const playerAvatar = (payload.avatar && typeof payload.avatar === 'string') ? payload.avatar : '🕵️‍♂️';

          const newP: Player = {
            id: `p_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
            name: playerName,
            avatar: playerAvatar,
            role: playerRole as any,
            isAlive: true,
            isConnected: true,
            isReady: true,
            isHost: false,
            joinedAt: Date.now(),
            seatNumber: nextSeat
          };
          copy.players.push(newP);
        } else if (actionType === 'LOCK_LOBBY') {
          copy.isLobbyLocked = payload.locked as boolean;
        } else if (actionType === 'UPDATE_SCENARIO') {
          copy.scenarioId = payload.scenarioId as string;
        } else if (actionType === 'REPLAY_SET') {
          if (Array.isArray(payload.players)) {
            copy.players = (payload.players as Player[]).map((p, idx) => ({
              ...p,
              isAlive: true,
              isConnected: true,
              isReady: true,
              hasShield: Boolean(ROLE_DEFINITIONS[p.role as string]?.hasNightShield || p.role === 'ARMORED'),
              seatNumber: p.seatNumber || idx + 1
            }));
            copy.rolesDistributed = true;
          }
          if (payload.scenarioId) copy.scenarioId = payload.scenarioId as string;
          copy.phase = (payload.phase as GamePhase) || 'LOBBY';
          copy.dayNumber = 1;
          copy.accusations = [];
          copy.nightActions = [];
          copy.votes = [];
          copy.votingState = undefined;
          copy.abilityUsage = {};
          copy.lastBlockedTargetId = null;
          copy.nostradamusSide = undefined;
          copy.morningChronicle = '';
          copy.winner = null;
          copy.gameStartedAt = isPreGamePhase(copy.phase) ? undefined : Date.now();
          copy.gameEndedAt = undefined;
        } else if (actionType === 'UPDATE_PLAYERS') {
          if (Array.isArray(payload.players)) {
            copy.players = payload.players as Player[];
          }
        } else if (actionType === 'UPDATE_HOUSE_RULES') {
          copy.houseRules = (payload.houseRules || payload.rules) as any;
        } else if (actionType === 'PUBLISH_CHRONICLE') {
          copy.morningChronicle = (payload.chronicle || payload.text) as string;
        } else if (actionType === 'DEAL_ROLES' || actionType === 'DISTRIBUTE_ROLES') {
          const deck = ((copy as any).deckRoles || []) as DeckRoleItem[];
          const baseRoles: RoleId[] = deck.length > 0
            ? deck.map(d => d.roleId)
            : (DEFAULT_SCENARIOS.find(s => s.id === copy.scenarioId)?.roles || ['GODFATHER', 'DOCTOR_LECTER', 'MAFIA_SIMPLE', 'DOCTOR', 'DETECTIVE', 'SNIPER', 'ARMORED', 'CITIZEN_SIMPLE', 'CITIZEN_SIMPLE', 'CITIZEN_SIMPLE']);

          const balancedRoles = balanceScenarioRoles(baseRoles, copy.players.length, copy.scenarioId);
          const shuffledRoles = [...balancedRoles].sort(() => Math.random() - 0.5);
          copy.players = copy.players.map((p, idx) => {
            const assignedRole = shuffledRoles[idx] || p.role || 'CITIZEN_SIMPLE';
            const def = ROLE_DEFINITIONS[assignedRole as string];
            return {
              ...p,
              role: assignedRole,
              hasShield: Boolean(def?.hasNightShield || assignedRole === 'ARMORED'),
              roleRevealedAndConfirmed: false
            };
          });
          copy.rolesDistributed = true;
        } else if (actionType === 'RESOLVE_VOTING_TIE') {
          const resolution = payload.resolution as string;
          const candidateIds = (payload.candidateIds as string[]) || [];
          const candidates = copy.players.filter(p => candidateIds.includes(p.id));

          if (resolution === 'REVOTE') {
            copy.votes = [];
            if (copy.votingState) {
              copy.votingState.votes = {};
              copy.votingState.manualCount = 0;
              copy.votingState.defenseCandidates = candidateIds;
              copy.votingState.stage = 'EXIT_VOTE';
            }
          } else if (resolution === 'NO_ELIMINATION') {
            copy.activeDefensePlayers = [];
            copy.players.forEach(p => {
              if (candidateIds.includes(p.id)) p.inDefense = false;
            });
            if (copy.votingState) copy.votingState.isOpen = false;
          } else if (resolution === 'RANDOM_DRAW') {
            if (candidates.length > 0) {
              const unlucky = candidates[Math.floor(Math.random() * candidates.length)];
              unlucky.isAlive = false;
              unlucky.inDefense = false;
              unlucky.eliminationCause = 'DAY_VOTE';
            }
          } else if (resolution === 'ELIMINATE_BOTH') {
            candidates.forEach(c => {
              c.isAlive = false;
              c.inDefense = false;
              c.eliminationCause = 'DAY_VOTE';
            });
          }
        } else if (actionType === 'REVEAL_AND_CONFIRM_ROLE') {
          const p = copy.players.find(x => x.id === payload.playerId);
          if (p) p.roleRevealedAndConfirmed = true;
        } else if (actionType === 'CONVERT_TO_BOT') {
          const p = copy.players.find(x => x.id === payload.playerId);
          if (p) {
            p.isBot = true;
            if (!p.name.includes('🤖')) p.name = `🤖 ${p.name}`;
          }
        }

        copy.updatedAt = Date.now();
        saveActiveRoomState(copy);
        return copy;
      });
    }
  }, [room, language, currentPlayerId]);

  // Join Room Handler for Mobile Player
  const handleJoinRoom = async (roomIdToJoin: string, playerName: string, avatar: string, token?: string) => {
    try {
      const res = await fetch(`/api/rooms/${roomIdToJoin}/join`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({ name: playerName, avatar, joinToken: token })
      });

      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        let errMessage = language === 'en' ? 'Room code is invalid or the game has already started.' : 'کد اتاق معتبر نیست یا بازی آغاز شده است.';
        if (contentType.includes('application/json')) {
          try {
            const errData = await res.json();
            errMessage = errData.error || errData.message || errMessage;
          } catch {
            // ignore
          }
        }
        throw new Error(errMessage);
      }

      const data = await res.json();
      setRoom(data.room);
      setCurrentPlayerId(data.player.id);
      connectToRoomSSE(roomIdToJoin);
      setViewMode('PLAYER');
      soundEngine.playGong();
    } catch (err: unknown) {
      console.error('Join error:', err);
      const message = err instanceof Error ? err.message : (language === 'en' ? 'Room code is invalid or the game has already started.' : 'کد اتاق معتبر نیست یا بازی آغاز شده است.');
      setConnectionError(message);
    }
  };

  // Auto-fill seats for the active scenario's exact player count (works both online & on static GitHub Pages)
  const handleAddTestBots = async () => {
    if (!room) return;
    const activeSc = DEFAULT_SCENARIOS.find(s => s.id === room.scenarioId) || DEFAULT_SCENARIOS[0];
    const targetCount = Math.max(activeSc.recommendedPlayerCount || activeSc.roles.length || 10, 6);
    const isEnLang = language === 'en';
    let appliedOnServer = false;

    if (!IS_STATIC_HOSTING) {
      try {
        const res = await fetch(`/api/rooms/${room.roomId}/bots`, {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          body: JSON.stringify({ count: targetCount })
        });
        const contentType = res.headers.get('content-type') || '';
        if (res.ok && contentType.includes('application/json')) {
          const data = await res.json();
          if (data && data.room) {
            setRoom(data.room);
            soundEngine.playGong();
            appliedOnServer = true;
          }
        }
      } catch (err) {
        console.warn('Backend bot fill unavailable, filling seats locally:', err);
      }
    }

    if (!appliedOnServer) {
      setRoom(prev => {
        if (!prev) return null;
        const copy: RoomState = JSON.parse(JSON.stringify(prev));
        const needed = Math.max(0, targetCount - copy.players.length);
        const startIdx = copy.players.length;
        const avatars = ['🕵️‍♂️', '🎭', '🦊', '🦉', '🐺', '🎩', '🕶️', '🦅', '🦁', '♟️', '🗡️', '🛡️'];
        for (let i = 0; i < needed; i++) {
          const seatNo = startIdx + i + 1;
          copy.players.push({
            id: `seat_${Date.now()}_${seatNo}_${Math.random().toString(36).slice(2, 5)}`,
            name: `${isEnLang ? 'Player' : 'بازیکن'} ${seatNo}`,
            avatar: avatars[(seatNo - 1) % avatars.length],
            role: 'CITIZEN_SIMPLE',
            isAlive: true,
            isConnected: true,
            isReady: true,
            isHost: false,
            isBot: true,
            joinedAt: Date.now(),
            seatNumber: seatNo,
            fouls: 0,
            roleRevealedAndConfirmed: false,
          });
        }
        const balanced = balanceScenarioRoles(activeSc.roles, copy.players.length, activeSc.id);
        const shuffled = [...balanced].sort(() => Math.random() - 0.5);
        copy.players = copy.players.map((p, idx) => ({
          ...p,
          role: shuffled[idx] || 'CITIZEN_SIMPLE',
        }));
        return copy;
      });
      soundEngine.playGong();
    }

    showToast(
      isEnLang
        ? `${targetCount} seats filled with balanced roles!`
        : `${targetCount} صندلی با نقش‌های بالانس‌شده چیده شد!`
    );
  };

  // Current Player entity for player mode (strict: never leak Seat 1 when PLAYER has not joined!)
  const currentPlayer = viewMode === 'PLAYER'
    ? (currentPlayerId ? room?.players.find(p => p.id === currentPlayerId) : undefined)
    : (room?.players.find(p => p.id === currentPlayerId) || room?.players[0]);

  // Handle game creation from GameCreatorScreen (shuffles deckRoles so Seat 1 isn't always Godfather!)
  const handleGameCreated = async (params: {
    scenarioId: string;
    totalSeats: number;
    deckRoles: DeckRoleItem[];
    prefilledNames: string[];
    firstNightAwakeRoles: RoleId[];
    gameLanguage: Language;
    hostName: string;
  }) => {
    const newRoomId = 'MAFIA-' + Math.random().toString(36).substring(2, 6).toUpperCase();
    const newJoinToken = Math.random().toString(36).substring(2, 8);
    const newHostToken = 'host_' + Date.now();
    const shuffledDeck = [...params.deckRoles].sort(() => Math.random() - 0.5);

    const newPlayers: Player[] = Array.from({ length: params.totalSeats }).map((_, idx) => {
      const name = params.prefilledNames[idx] || `${language === 'en' ? 'Player' : 'بازیکن'} ${idx + 1}`;
      const roleItem = shuffledDeck[idx];
      return {
        id: `p_${Date.now()}_${idx}_${Math.random().toString(36).substring(2, 6)}`,
        name,
        avatar: '🕵️‍♂️',
        role: roleItem ? roleItem.roleId : 'CITIZEN_SIMPLE',
        isAlive: true,
        isConnected: true,
        isReady: true,
        isHost: false,
        joinedAt: Date.now(),
        seatNumber: idx + 1,
        fouls: 0,
        roleRevealedAndConfirmed: false
      };
    });

    const newRoomState: RoomState = {
      roomId: newRoomId,
      hostToken: newHostToken,
      joinToken: newJoinToken,
      scenarioId: params.scenarioId,
      phase: 'RULES_REVIEW',
      dayNumber: 1,
      isTimerRunning: false,
      timerSeconds: 60,
      timerTotal: 60,
      isLobbyLocked: false,
      players: newPlayers,
      accusations: [],
      nightActions: [],
      votes: [],
      announcements: [
        {
          id: `ann_${Date.now()}`,
          title: language === 'en' ? 'Game Created' : 'بازی ایجاد شد',
          content: language === 'en'
            ? `Host table successfully initialized with selected scenario and ${params.totalSeats} players.`
            : `میز گرداننده با سناریوی انتخابی و ${params.totalSeats} بازیکن با موفقیت آماده شد.`,
          phase: 'RULES_REVIEW',
          dayNumber: 1,
          timestamp: Date.now(),
          isPublic: true,
          type: 'INFO'
        }
      ],
      createdAt: Date.now(),
      updatedAt: Date.now(),
      deckRoles: params.deckRoles,
      firstNightAwakeRoles: params.firstNightAwakeRoles
    } as any;

    setRoom(newRoomState);
    saveActiveRoomState(newRoomState);
    setViewMode('HOST');
    soundEngine.playGong();

    try {
      await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomId: newRoomId,
          hostToken: newHostToken,
          scenarioId: params.scenarioId,
          totalSeats: params.totalSeats,
          deckRoles: params.deckRoles,
          players: newPlayers
        })
      });
      connectToRoomSSE(newRoomId, newHostToken);
    } catch (e) {
      console.warn('Backend creation failed, using local room state:', e);
    }

    return { roomId: newRoomId, joinToken: newJoinToken };
  };

  // Zero Cold-Start: 1-Tap Quick-Start Party Room from HomeScreen
  const handleQuickStartParty = useCallback(async (scenarioId: string) => {
    const preset = DEFAULT_SCENARIOS.find(s => s.id === scenarioId) || DEFAULT_SCENARIOS[0];
    const seatCount = preset.recommendedPlayerCount || preset.roles.length || 10;
    const deckRoles: DeckRoleItem[] = preset.roles.map((r, i) => ({
      id: `quick_${i}_${r}`,
      roleId: r
    }));
    const defaultPrefix = language === 'en' ? 'Player' : language === 'ar' ? 'لاعب' : language === 'tr' ? 'Oyuncu' : 'بازیکن';
    const prefilledNames = Array.from({ length: seatCount }, (_, idx) => `${defaultPrefix} ${idx + 1}`);
    await handleGameCreated({
      scenarioId: preset.id,
      totalSeats: seatCount,
      deckRoles,
      prefilledNames,
      firstNightAwakeRoles: ['BARTENDER', 'DETECTIVE'],
      gameLanguage: language,
      hostName: language === 'en' ? 'Host' : 'گرداننده'
    });
    setActiveScreen('PLAYING');
    setViewMode('HOST');
    showToast(
      language === 'en'
        ? `Quick room ready (${seatCount} seats)! Tap "Deal Roles & Start".`
        : `اتاق سریع با ${seatCount} صندلی آماده شد! دکمه «پخش نقش» را بزن.`
    );
  }, [language, showToast]);

  // 1. Landing Screen (Point 1 of 16-point spec)
  if (activeScreen === 'HOME') {
    return (
      <ErrorBoundary language={language} onRecover={() => dispatchAction('EMERGENCY_UNSTICK_RECOVERY')}>
        <HomeScreen
          onOpenCreateGame={() => {
            setActiveScreen('GAME_CREATOR');
            soundEngine.playTick();
          }}
          onQuickStartScenario={handleQuickStartParty}
          onOpenJoinGame={() => {
            setActiveScreen('PLAYING');
            setViewMode('PLAYER');
            setIsJoinModalOpen(true);
            soundEngine.playTick();
          }}
          onOpenScenarios={() => {
            setIsPresetScenariosOpen(true);
            soundEngine.playTick();
          }}
          onOpenRuleSearch={() => {
            setIsRuleSearchOpen(true);
            soundEngine.playTick();
          }}
          onOpenMatrixModal={() => {
            setActiveMatrixScenarioId(room?.scenarioId || 'classic');
            setIsMatrixModalOpen(true);
            soundEngine.playTick();
          }}
          onOpenAiScenarioBuilder={() => {
            requireAdminAccess(
              language === 'en' ? 'AI Scenario Architect (Game Content Management)' : 'معمار سناریو و مدیریت محتوای بازی',
              () => setIsAiScenarioBuilderOpen(true)
            );
          }}
          onOpenDualSimulator={() => {
            setActiveScreen('PLAYING');
            setViewMode('DUAL');
            soundEngine.playTick();
          }}
          onOpenAuthProfile={() => {
            setIsAuthProfileOpen(true);
            soundEngine.playTick();
          }}
          onOpenOnlineMeeting={() => {
            setIsOnlineMeetingOpen(true);
            soundEngine.playTick();
          }}
          isMuted={isMuted}
          onToggleMute={() => {
            setIsMuted(!isMuted);
            soundEngine.toggleMute();
          }}
          language={language}
          onSelectLanguage={setLanguage}
          activeRoom={room}
          onReturnToActiveRoom={() => {
            setActiveScreen('PLAYING');
            soundEngine.playTick();
          }}
          onDeleteActiveRoom={handleDeleteRunningGame}
          onOpenAutomatedQA={() => {
            requireAdminAccess(
              language === 'en' ? 'Automated QA Suite & Test Results' : 'مجموعه آزمون‌های خودکار QA و نتایج تست‌ها',
              () => setIsAutomatedQAOpen(true)
            );
          }}
          onOpenFullGameReport={() => {
            requireAdminAccess(
              language === 'en' ? 'Full Game Test Report' : 'گزارش جامع شبیه‌سازی ۱۸ نفره',
              () => setIsFullGameReportOpen(true)
            );
          }}
          onOpenTestBench={() => {
            requireAdminAccess(
              language === 'en' ? 'Multiplayer Test Bench' : 'میز تست و شبیه‌ساز چندنفره',
              () => setIsTestBenchOpen(true)
            );
          }}
          onOpenUserStories={() => {
            requireAdminAccess(
              language === 'en' ? 'User Stories & Test Suite' : 'داستان‌های کاربری و تست سناریوها',
              () => setIsUserStoriesOpen(true)
            );
          }}
        />

        <React.Suspense fallback={null}>
          {isPresetScenariosOpen && (
            <PresetScenariosModal
              isOpen={isPresetScenariosOpen}
              onClose={() => setIsPresetScenariosOpen(false)}
              language={language}
              currentScenarioId={room?.scenarioId}
              onSelectScenario={(scenario) => {
                dispatchAction('UPDATE_SCENARIO', { scenarioId: scenario.id });
                setIsPresetScenariosOpen(false);
              }}
              onOpenDeckEditorWithScenario={(scenario) => {
                setEditingScenarioForDeck(scenario);
                setIsPresetScenariosOpen(false);
                setIsDeckBuilderOpen(true);
              }}
            />
          )}

          {isDeckBuilderOpen && (
            <DeckBuilderModal
              isOpen={isDeckBuilderOpen}
              onClose={() => {
                setIsDeckBuilderOpen(false);
                setEditingScenarioForDeck(null);
              }}
              language={language}
              onConfirmDeck={(deck: DeckRoleItem[]) => {
                dispatchAction('SET_DECK', { deckRoles: deck });
                setIsDeckBuilderOpen(false);
                setEditingScenarioForDeck(null);
              }}
              initialDeck={
                editingScenarioForDeck
                  ? editingScenarioForDeck.roles.map((r, i) => ({ id: `role_${i}_${r}`, roleId: r }))
                  : (room as any)?.deckRoles
              }
              initialScenarioName={editingScenarioForDeck?.name}
            />
          )}

          {isOnlineMeetingOpen && (
            <OnlineMeetingModal
              isOpen={isOnlineMeetingOpen}
              onClose={() => setIsOnlineMeetingOpen(false)}
              room={room}
              isHost={viewMode === 'HOST' || viewMode === 'DUAL'}
              language={language}
              onUpdateMeetingLink={(url, platform) => {
                dispatchAction('UPDATE_MEETING_LINK', { meetingUrl: url, meetingPlatform: platform });
              }}
            />
          )}

          {isAuthProfileOpen && (
            <AuthProfileModal
              isOpen={isAuthProfileOpen}
              onClose={() => setIsAuthProfileOpen(false)}
              language={language}
              onOpenAutomatedQA={() => setIsAutomatedQAOpen(true)}
              onOpenFullGameReport={() => setIsFullGameReportOpen(true)}
              onOpenTestBench={() => setIsTestBenchOpen(true)}
              onOpenUserStories={() => setIsUserStoriesOpen(true)}
              onOpenAiScenarioBuilder={() => setIsAiScenarioBuilderOpen(true)}
            />
          )}

          {isRuleSearchOpen && (
            <RuleSearchModal
              isOpen={isRuleSearchOpen}
              onClose={() => setIsRuleSearchOpen(false)}
              language={language}
            />
          )}

          {isMatrixModalOpen && (
            <InteractiveMatrixModal
              isOpen={isMatrixModalOpen}
              onClose={() => setIsMatrixModalOpen(false)}
              language={language}
              initialScenarioId={activeMatrixScenarioId}
              onApplyScenario={(scenarioId) => {
                dispatchAction('UPDATE_SCENARIO', { scenarioId });
                setIsMatrixModalOpen(false);
              }}
              onOpenDeckEditorWithScenario={(scenario) => {
                setEditingScenarioForDeck(scenario);
                setIsMatrixModalOpen(false);
                setIsDeckBuilderOpen(true);
              }}
              onAddRoleToDeck={(roleNameOrId) => {
                const matchedRole = Object.keys(ROLE_DEFINITIONS).find(k => 
                  k.toLowerCase() === roleNameOrId.toLowerCase() || 
                  ROLE_DEFINITIONS[k as RoleId]?.nameKey === roleNameOrId
                ) as RoleId || 'CITIZEN_SIMPLE';
                
                if (room) {
                  const currentDeck = (room as any).deckRoles || [];
                  const updatedDeck = [...currentDeck, { id: `role_${Date.now()}_${matchedRole}`, roleId: matchedRole }];
                  dispatchAction('SET_DECK', { deckRoles: updatedDeck });
                }
              }}
              onOpenRoleGuide={() => {
                setIsMatrixModalOpen(false);
                setIsRoleGuideOpen(true);
              }}
            />
          )}

          {isAiScenarioBuilderOpen && (
            <AiScenarioBuilderModal
              isOpen={isAiScenarioBuilderOpen}
              onClose={() => setIsAiScenarioBuilderOpen(false)}
              language={language}
              onScenarioAdded={(scenario) => {
                setActiveMatrixScenarioId(scenario.id);
                setIsMatrixModalOpen(true);
              }}
              onOpenMatrixWithScenario={(scenarioId) => {
                setActiveMatrixScenarioId(scenarioId);
                setIsMatrixModalOpen(true);
              }}
            />
          )}

          {isJoinModalOpen && (
            <QRScannerModal
              isOpen={isJoinModalOpen}
              onClose={() => setIsJoinModalOpen(false)}
              onJoinRoom={handleJoinRoom}
              language={language}
              initialRoomId={joinUrlParams.roomId || room?.roomId || ''}
              initialToken={joinUrlParams.token || ''}
            />
          )}

          {isAutomatedQAOpen && (
            <AutomatedQASuiteModal
              isOpen={isAutomatedQAOpen}
              onClose={() => setIsAutomatedQAOpen(false)}
              language={language}
            />
          )}

          {isFullGameReportOpen && (
            <FullGameTestReportModal
              isOpen={isFullGameReportOpen}
              onClose={() => setIsFullGameReportOpen(false)}
              onApplyGameToRoom={(players) => dispatchAction('SET_PLAYERS', { players })}
              language={language}
            />
          )}

          {isTestBenchOpen && (
            <MultiPlayerTestBenchModal
              isOpen={isTestBenchOpen}
              onClose={() => setIsTestBenchOpen(false)}
              room={room || undefined}
              onApplyBotsToRoom={(players) => dispatchAction('SET_PLAYERS', { players })}
              language={language}
            />
          )}

          {isUserStoriesOpen && (
            <UserStoriesChecklistModal
              isOpen={isUserStoriesOpen}
              onClose={() => setIsUserStoriesOpen(false)}
              language={language}
            />
          )}
        </React.Suspense>
      </ErrorBoundary>
    );
  }

  // 2. Game Creator Screen for God (Point 2 of 16-point spec)
  if (activeScreen === 'GAME_CREATOR') {
    return (
      <ErrorBoundary language={language} onRecover={() => dispatchAction('EMERGENCY_UNSTICK_RECOVERY')}>
        <GameCreatorScreen
          onBackToHome={() => {
            setActiveScreen('HOME');
            soundEngine.playTick();
          }}
          onGameCreated={handleGameCreated}
          onProceedToConsole={() => {
            setActiveScreen('PLAYING');
            setViewMode('HOST');
            setIsRulesModalOpen(true);
          }}
          language={language}
          onSelectLanguage={setLanguage}
        />
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary language={language} onRecover={() => dispatchAction('EMERGENCY_UNSTICK_RECOVERY')}>
      <div className="min-h-screen bg-[#0b0d12] text-[#f4f6fa] flex flex-col font-sans selection:bg-[#e5a93c] selection:text-[#0b0d12]" dir={isRtlLanguage(language) ? 'rtl' : 'ltr'}>
      
      {/* Universal Top Header */}
      <Header
        viewMode={viewMode}
        setViewMode={setViewMode}
        language={language}
        setLanguage={setLanguage}
        isMuted={isMuted}
        setIsMuted={setIsMuted}
        onOpenSoundboard={() => setIsSoundboardOpen(true)}
        onOpenHistory={() => setIsHistoryOpen(true)}
        onOpenFlutterExport={() => setIsFlutterExportOpen(true)}
        onOpenTestBench={() => {
          requireAdminAccess(
            language === 'en' ? 'Multiplayer Test Bench' : 'میز تست و شبیه‌ساز چندنفره',
            () => setIsTestBenchOpen(true)
          );
        }}
        onOpenRuleSearch={() => setIsRuleSearchOpen(true)}
        onOpenFullGameReport={() => {
          requireAdminAccess(
            language === 'en' ? 'Full Game Test Report' : 'گزارش جامع شبیه‌سازی ۱۸ نفره',
            () => setIsFullGameReportOpen(true)
          );
        }}
        onOpenMatrixModal={() => {
          setActiveMatrixScenarioId(room?.scenarioId || 'classic');
          setIsMatrixModalOpen(true);
        }}
        onOpenPresetScenarios={() => setIsPresetScenariosOpen(true)}
        onOpenRoleGuide={() => setIsRoleGuideOpen(true)}
        onOpenAiScenarioBuilder={() => {
          requireAdminAccess(
            language === 'en' ? 'AI Scenario Architect (Game Content Management)' : 'معمار سناریو و مدیریت محتوای بازی',
            () => setIsAiScenarioBuilderOpen(true)
          );
        }}
        onOpenGameProfileModal={() => setIsGameProfileOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenBugReport={() => setIsBugReportOpen(true)}
        onOpenAutomatedQA={() => {
          requireAdminAccess(
            language === 'en' ? 'Automated QA Suite & Test Results' : 'مجموعه آزمون‌های خودکار QA و نتایج تست‌ها',
            () => setIsAutomatedQAOpen(true)
          );
        }}
        onOpenGodTable={() => setIsGlobalGodDrawerOpen(true)}
        onOpenOnlineMeeting={() => setIsOnlineMeetingOpen(true)}
        onOpenUserStories={() => {
          requireAdminAccess(
            language === 'en' ? 'User Stories & Test Suite' : 'داستان‌های کاربری و تست سناریوها',
            () => setIsUserStoriesOpen(true)
          );
        }}
        onOpenJoinModal={() => setIsJoinModalOpen(true)}
        onOpenAuthProfile={() => setIsAuthProfileOpen(true)}
        onOpenGeminiAssistant={() => setIsGeminiAssistantOpen(true)}
        onNewGame={handleCreateNewGame}
        onDeleteGame={handleDeleteRunningGame}
        isSuperAdminUser={isAuthorizedAdmin}
        onGoHome={() => setActiveScreen('HOME')}
        roomId={viewMode === 'PLAYER' && !currentPlayer ? undefined : room?.roomId}
        isOnline={isOnline}
        isNightPhase={room?.phase === 'NIGHT'}
        onForceSync={forceSyncRoom}
        latencyMs={latencyMs}
        isSyncing={isSyncing}
      />

      {/* 16-Point Game Phase Stepper (hidden when Player has not joined any room yet) */}
      {room && !(viewMode === 'PLAYER' && !currentPlayer) && (
        <div className="max-w-7xl mx-auto w-full px-2 sm:px-6 pt-3">
          <GamePhaseStepper
            currentPhase={room.phase}
            dayNumber={room.dayNumber}
            language={language}
            onSelectPhase={viewMode === 'PLAYER' ? undefined : (phase) => dispatchAction('SET_PHASE', { phase })}
          />
        </div>
      )}

      {/* Main Screen Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-1.5 sm:p-6">
        
        {connectionError && (
          <div className="mb-4 p-4 rounded-2xl bg-[#1a0f12] border border-rose-500/50 text-rose-300 text-xs font-bold flex items-center justify-between shadow-xl">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-rose-400" />
              <span>{connectionError}</span>
            </div>
            <button
              onClick={() => setConnectionError(null)}
              className="text-xs px-3 py-1.5 bg-white/10 rounded-xl text-slate-200 hover:text-white"
            >
              {translations[language]?.understood || 'متوجه شدم'}
            </button>
          </div>
        )}

        {!room ? (
          <div className="flex flex-col items-center justify-center py-28 text-center space-y-4">
            <div className="w-16 h-16 rounded-3xl bg-amber-500/10 text-amber-400 flex items-center justify-center border border-amber-500/20 animate-pulse">
              <RefreshCw className="w-8 h-8 animate-spin" />
            </div>
            <h3 className="text-lg font-bold text-[#e2e2e7]">
              {translations[language]?.preparingSystem || 'در حال آماده‌سازی سیستم‌عامل مافیا...'}
            </h3>
            <p className="text-xs text-slate-400">
              {translations[language]?.connectingServer || 'اتصال به وب‌سرور و پیکربندی پروتکل همگام‌سازی بی‌درنگ'}
            </p>
          </div>
        ) : viewMode === 'HOST' ? (
          <HostConsoleView
            room={room}
            onSetPhase={(phase, dayNum) => dispatchAction('SET_PHASE', { phase, dayNumber: dayNum })}
            onTimerControl={(seconds, total, isRunning) => dispatchAction('TIMER_CONTROL', { seconds, total, isRunning })}
            onUpdateScenario={(scenarioId) => dispatchAction('UPDATE_SCENARIO', { scenarioId })}
            onLockLobby={(locked) => dispatchAction('LOCK_LOBBY', { locked })}
            onStartGame={() => dispatchAction('START_GAME')}
            onAddTestBots={handleAddTestBots}
            onKickPlayer={(playerId) => dispatchAction('KICK_PLAYER', { playerId })}
            onRenamePlayer={(playerId, newName) => dispatchAction('RENAME_PLAYER', { playerId, newName })}
            onChangeRole={(playerId, newRole) => dispatchAction('CHANGE_ROLE', { playerId, role: newRole })}
            onReorderPlayers={(reordered) => dispatchAction('UPDATE_PLAYERS', { players: reordered })}
            onUpdateHouseRules={(rules) => dispatchAction('UPDATE_HOUSE_RULES', { houseRules: rules, rules })}
            onKillPlayer={(playerId) => dispatchAction('KILL_PLAYER', { playerId })}
            onRevivePlayer={(playerId) => dispatchAction('REVIVE_PLAYER', { playerId })}
            onSendToDefense={(playerId) => dispatchAction('SEND_TO_DEFENSE', { playerId })}
            onAddAccusation={(accuserId, targetId) => dispatchAction('ADD_ACCUSATION', { accuserId, targetId })}
            onResolveNight={(deadPlayerIds, mutedPlayerId, narrative, brokenShieldPlayerIds) => {
              void dispatchAction('RESOLVE_NIGHT', { deadPlayerIds, mutedPlayerId, narrative, brokenShieldPlayerIds });
            }}
            onPublishChronicle={(text) => dispatchAction('PUBLISH_CHRONICLE', { chronicle: text, text })}
            onEliminatePlayer={(playerId) => dispatchAction('ELIMINATE_PLAYER', { playerId })}
            onClearDefense={() => dispatchAction('CLEAR_DEFENSE')}
            onHostAction={(actionType, payload) => dispatchAction(actionType, payload)}
            onAddPlayer={(name, seatNumber, role) => dispatchAction('ADD_SINGLE_PLAYER', { name, seatNumber, role })}
            onResolveTie={(resolution, candidateIds) => dispatchAction('RESOLVE_VOTING_TIE', { resolution, candidateIds })}
            onDeleteGame={handleDeleteRunningGame}
            language={language}
          />
        ) : viewMode === 'PLAYER' ? (
          currentPlayer ? (
            <PlayerCityScreen
              room={room}
              currentPlayer={currentPlayer}
              onSendAccusation={(targetId) => dispatchAction('ADD_ACCUSATION', { accuserId: currentPlayer.id, targetId })}
              onVote={(targetPlayerId, voteValue) => dispatchAction('SUBMIT_VOTE', { targetPlayerId, voteValue })}
              onConfirmRoleSeen={() => dispatchAction('REVEAL_AND_CONFIRM_ROLE', { playerId: currentPlayer.id })}
              language={language}
            />
          ) : (
            <div className="mafia-deco-frame p-8 text-center space-y-4 max-w-md mx-auto my-12">
              <QrCode className="w-12 h-12 text-[var(--accent-brass)] mx-auto" />
              <h3 className="text-lg font-bold text-[var(--text-primary)]">
                {translations[language]?.notConnectedYet || 'شما هنوز به هیچ اتاقی متصل نیستید'}
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                {translations[language]?.joinRoomPrompt || 'برای ورود به بازی گرداننده، روی دکمه زیر کلیک کنید و کد اتاق یا بارکد را وارد نمایید.'}
              </p>
              <button
                onClick={() => setIsJoinModalOpen(true)}
                className="mafia-brass-btn w-full py-3 text-xs cursor-pointer"
              >
                {translations[language]?.enterRoomCodeOrScanQr || 'ورود با کد اتاق یا اسکن QR'}
              </button>
              <button
                onClick={() => setActiveScreen('HOME')}
                className="ui-btn-secondary w-full py-2.5 text-xs cursor-pointer"
              >
                {language === 'en' ? 'Back to Home' : language === 'ar' ? 'العودة للرئيسية' : language === 'tr' ? 'Ana Sayfaya Dön' : 'بازگشت به صفحه اصلی'}
              </button>
            </div>
          )
        ) : (
          /* Dual Simulator View */
          <DualSimulatorView
            room={room}
            onSetPhase={(phase, dayNum) => dispatchAction('SET_PHASE', { phase, dayNumber: dayNum })}
            onTimerControl={(seconds, total, isRunning) => dispatchAction('TIMER_CONTROL', { seconds, total, isRunning })}
            onUpdateScenario={(scenarioId) => dispatchAction('UPDATE_SCENARIO', { scenarioId })}
            onLockLobby={(locked) => dispatchAction('LOCK_LOBBY', { locked })}
            onStartGame={() => dispatchAction('START_GAME')}
            onAddTestBots={handleAddTestBots}
            onKickPlayer={(playerId) => dispatchAction('KICK_PLAYER', { playerId })}
            onRenamePlayer={(playerId, newName) => dispatchAction('RENAME_PLAYER', { playerId, newName })}
            onChangeRole={(playerId, newRole) => dispatchAction('CHANGE_ROLE', { playerId, role: newRole })}
            onReorderPlayers={(reordered) => dispatchAction('UPDATE_PLAYERS', { players: reordered })}
            onUpdateHouseRules={(rules) => dispatchAction('UPDATE_HOUSE_RULES', { rules })}
            onKillPlayer={(playerId) => dispatchAction('KILL_PLAYER', { playerId })}
            onRevivePlayer={(playerId) => dispatchAction('REVIVE_PLAYER', { playerId })}
            onSendToDefense={(playerId) => dispatchAction('SEND_TO_DEFENSE', { playerId })}
            onAddAccusation={(accuserId, targetId) => dispatchAction('ADD_ACCUSATION', { accuserId, targetId })}
            onResolveNight={(deadPlayerIds, mutedPlayerId, narrative, brokenShieldPlayerIds) => {
              void dispatchAction('RESOLVE_NIGHT', { deadPlayerIds, mutedPlayerId, narrative, brokenShieldPlayerIds });
            }}
            onPublishChronicle={(text) => dispatchAction('PUBLISH_CHRONICLE', { text })}
            onEliminatePlayer={(playerId) => dispatchAction('ELIMINATE_PLAYER', { playerId })}
            onClearDefense={() => dispatchAction('CLEAR_DEFENSE')}
            onHostAction={(actionType, payload) => dispatchAction(actionType, payload)}
            onAddPlayer={(name, seatNumber, role) => {
              dispatchAction('ADD_MANUAL_PLAYER', { name, seatNumber, role });
            }}
            onVote={(targetPlayerId, voteValue) => dispatchAction('SUBMIT_VOTE', { targetPlayerId, voteValue })}
            onResolveTie={(resolution, candidateIds) => dispatchAction('RESOLVE_VOTING_TIE', { resolution, candidateIds })}
            language={language}
          />
        )}

      </main>

      {/* Floating Modals & Lazy-Loaded Overlays */}
      {isRulesModalOpen && room && (
        <RulesBriefingChecklistModal
          room={room}
          isHost={viewMode === 'HOST' || viewMode === 'DUAL'}
          onHostConfirmRead={() => {
            setIsRulesModalOpen(false);
            dispatchAction('SET_PHASE', { phase: 'ROLE_DEAL' });
          }}
          onDealRoles={() => {
            setIsRulesModalOpen(false);
            dispatchAction('DEAL_ROLES');
            dispatchAction('SET_PHASE', { phase: 'INTRO_DAY' });
          }}
          language={language}
        />
      )}

      <QRScannerModal
        isOpen={isJoinModalOpen}
        onClose={() => {
          setIsJoinModalOpen(false);
          if (viewMode === 'PLAYER' && !currentPlayer) {
            setActiveScreen('HOME');
          }
        }}
        onJoinRoom={handleJoinRoom}
        language={language}
        initialRoomId={joinUrlParams.roomId}
        initialToken={joinUrlParams.token}
      />

      {/* Entry Screen: Create or Join Game choice */}
      <WelcomeChoiceModal
        isOpen={isWelcomeChoiceOpen}
        onCreateGame={() => {
          setIsWelcomeChoiceOpen(false);
          setViewMode('HOST');
          setIsDeckBuilderOpen(true);
          soundEngine.playGong();
        }}
        onJoinGame={() => {
          setIsWelcomeChoiceOpen(false);
          setViewMode('PLAYER');
          setIsJoinModalOpen(true);
          soundEngine.playTick();
        }}
        onOpenMatrix={() => {
          setActiveMatrixScenarioId(room?.scenarioId || 'classic');
          setIsMatrixModalOpen(true);
        }}
        onOpenAiStudio={() => {
          setIsAiScenarioBuilderOpen(true);
        }}
        onOpenOnlineMeeting={() => {
          setIsOnlineMeetingOpen(true);
        }}
        onOpenUserStories={() => {
          setIsUserStoriesOpen(true);
        }}
        language={language}
        onSelectLanguage={setLanguage}
      />

      {/* Online Voice & Video Meeting Modal */}
      <OnlineMeetingModal
        isOpen={isOnlineMeetingOpen}
        onClose={() => setIsOnlineMeetingOpen(false)}
        room={room}
        isHost={viewMode === 'HOST' || viewMode === 'DUAL'}
        language={language}
        onUpdateMeetingLink={(url, platform) => {
          dispatchAction('UPDATE_MEETING_LINK', { meetingUrl: url, meetingPlatform: platform });
        }}
      />

      <React.Suspense fallback={null}>
        {isSoundboardOpen && (
          <SoundboardModal
            isOpen={isSoundboardOpen}
            onClose={() => setIsSoundboardOpen(false)}
            language={language}
          />
        )}

        {isHistoryOpen && (
          <GameHistoryModal
            isOpen={isHistoryOpen}
            onClose={() => setIsHistoryOpen(false)}
            onReplaySet={(players, scenarioId, autoStart) => {
              const phase = autoStart ? 'DAY_DISCUSSION' : 'LOBBY';
              dispatchAction('REPLAY_SET', { players, scenarioId, phase });
            }}
            language={language}
          />
        )}

        {isFlutterExportOpen && (
          <FlutterExportModal
            isOpen={isFlutterExportOpen}
            onClose={() => setIsFlutterExportOpen(false)}
            language={language}
          />
        )}

        {isPresetScenariosOpen && (
          <PresetScenariosModal
            isOpen={isPresetScenariosOpen}
            onClose={() => setIsPresetScenariosOpen(false)}
            language={language}
            currentScenarioId={room?.scenarioId}
            onSelectScenario={(scenario) => {
              dispatchAction('UPDATE_SCENARIO', { scenarioId: scenario.id });
              scenario.roles.forEach((roleId, idx) => {
                if (room?.players[idx]) {
                  dispatchAction('CHANGE_ROLE', { playerId: room.players[idx].id, role: roleId });
                }
              });
            }}
            onOpenDeckEditorWithScenario={(scenario) => {
              setEditingScenarioForDeck(scenario);
              setIsDeckBuilderOpen(true);
            }}
          />
        )}

        {isDeckBuilderOpen && (
          <DeckBuilderModal
            isOpen={isDeckBuilderOpen}
            onClose={() => {
              setIsDeckBuilderOpen(false);
              setEditingScenarioForDeck(null);
            }}
            language={language}
            onConfirmDeck={(deck: DeckRoleItem[], scenarioName?: string) => {
              dispatchAction('SET_DECK', { deckRoles: deck });
              deck.forEach((item, idx) => {
                if (room?.players[idx]) {
                  dispatchAction('CHANGE_ROLE', { playerId: room.players[idx].id, role: item.roleId });
                }
              });
              setIsDeckBuilderOpen(false);
              setEditingScenarioForDeck(null);
            }}
            initialDeck={
              editingScenarioForDeck
                ? editingScenarioForDeck.roles.map((r, i) => ({ id: `role_${i}_${r}`, roleId: r }))
                : (room as any)?.deckRoles
            }
            initialScenarioName={editingScenarioForDeck?.name}
          />
        )}

        {isTestBenchOpen && (
          <MultiPlayerTestBenchModal
            isOpen={isTestBenchOpen}
            onClose={() => setIsTestBenchOpen(false)}
            room={room || undefined}
            onApplyBotsToRoom={(players) => {
              dispatchAction('SET_PLAYERS', { players });
            }}
            onSimulateAccusations={() => {
              dispatchAction('SIMULATE_DAY_ACCUSATIONS');
            }}
            onSimulateNightActions={() => {
              if (room) {
                const alive = room.players.filter(p => p.isAlive);
                if (alive.length > 2) {
                  const victim = alive[Math.floor(Math.random() * alive.length)];
                  dispatchAction('RESOLVE_NIGHT', { 
                    deadPlayerIds: [victim.id],
                    narrative: language === 'en'
                      ? `Night Simulation: "${victim.name}" was targeted and eliminated by mafia shot.`
                      : `شبیه‌سازی شب: «${victim.name}» مورد هدف شلیک مافیا قرار گرفت.`
                  });
                }
              }
            }}
            onSimulateVotes={() => {
              if (room) {
                const alive = room.players.filter(p => p.isAlive);
                if (alive.length > 0) {
                  dispatchAction('SEND_TO_DEFENSE', { playerId: alive[0].id });
                }
              }
            }}
            language={language}
          />
        )}

        {isRuleSearchOpen && (
          <RuleSearchModal
            isOpen={isRuleSearchOpen}
            onClose={() => setIsRuleSearchOpen(false)}
            language={language}
          />
        )}

        {isFullGameReportOpen && (
          <FullGameTestReportModal
            isOpen={isFullGameReportOpen}
            onClose={() => setIsFullGameReportOpen(false)}
            onApplyGameToRoom={(players) => {
              dispatchAction('SET_PLAYERS', { players });
            }}
            language={language}
          />
        )}

        {isMatrixModalOpen && (
          <InteractiveMatrixModal
            isOpen={isMatrixModalOpen}
            onClose={() => setIsMatrixModalOpen(false)}
            language={language}
            initialScenarioId={activeMatrixScenarioId}
            onApplyScenario={(scenarioId) => {
              dispatchAction('UPDATE_SCENARIO', { scenarioId });
              setIsMatrixModalOpen(false);
            }}
            onOpenDeckEditorWithScenario={(scenario) => {
              setEditingScenarioForDeck(scenario);
              setIsMatrixModalOpen(false);
              setIsDeckBuilderOpen(true);
            }}
            onAddRoleToDeck={(roleNameOrId) => {
              const matchedRole = Object.keys(ROLE_DEFINITIONS).find(k => 
                k.toLowerCase() === roleNameOrId.toLowerCase() || 
                ROLE_DEFINITIONS[k as RoleId]?.nameKey === roleNameOrId
              ) as RoleId || 'CITIZEN_SIMPLE';
              
              if (room) {
                const currentDeck = (room as any).deckRoles || [];
                const updatedDeck = [...currentDeck, { id: `role_${Date.now()}_${matchedRole}`, roleId: matchedRole }];
                dispatchAction('SET_DECK', { deckRoles: updatedDeck });
              }
            }}
            onOpenRoleGuide={(roleId) => {
              setIsMatrixModalOpen(false);
              setIsRoleGuideOpen(true);
            }}
          />
        )}

        {isAiScenarioBuilderOpen && (
          <AiScenarioBuilderModal
            isOpen={isAiScenarioBuilderOpen}
            onClose={() => setIsAiScenarioBuilderOpen(false)}
            language={language}
            onScenarioAdded={(scenario) => {
              setActiveMatrixScenarioId(scenario.id);
              setIsMatrixModalOpen(true);
            }}
            onOpenMatrixWithScenario={(scenarioId) => {
              setActiveMatrixScenarioId(scenarioId);
              setIsMatrixModalOpen(true);
            }}
          />
        )}

        {isGameProfileOpen && room && (
          <GameProfileModal
            isOpen={isGameProfileOpen}
            onClose={() => setIsGameProfileOpen(false)}
            room={room}
            language={language}
            onSelectRoleForClash={() => {
              setIsGameProfileOpen(false);
              setActiveMatrixScenarioId(room.scenarioId || 'classic');
              setIsMatrixModalOpen(true);
            }}
          />
        )}

        {isRoleGuideOpen && (
          <RoleGuideModal
            isOpen={isRoleGuideOpen}
            onClose={() => setIsRoleGuideOpen(false)}
            language={language}
            onAddRoleToDeck={(roleId) => {
              if (room) {
                const currentDeck = (room as any).deckRoles || [];
                const updatedDeck = [...currentDeck, { id: `role_${Date.now()}_${roleId}`, roleId }];
                dispatchAction('SET_DECK', { deckRoles: updatedDeck });
              }
            }}
            onOpenMatrixForRole={(roleId) => {
              setIsRoleGuideOpen(false);
              setActiveMatrixScenarioId(room?.scenarioId || 'classic');
              setIsMatrixModalOpen(true);
            }}
          />
        )}

        {isSettingsOpen && (
          <ComprehensiveSettingsModal
            isOpen={isSettingsOpen}
            onClose={() => setIsSettingsOpen(false)}
            language={language}
            onLanguageChange={setLanguage}
            settings={extendedSettings}
            onSaveSettings={(newSettings) => {
              setExtendedSettings(newSettings);
              saveLocalSettings(newSettings);
            }}
            onResetToDefaults={() => {
              const defaults = defaultSettings as ExtendedAppSettings;
              setExtendedSettings(defaults);
              saveLocalSettings(defaults);
            }}
            onOpenBugReport={() => setIsBugReportOpen(true)}
          />
        )}

        {isAutomatedQAOpen && (
          <AutomatedQASuiteModal
            isOpen={isAutomatedQAOpen}
            onClose={() => setIsAutomatedQAOpen(false)}
            language={language}
          />
        )}

        {isUserStoriesOpen && (
          <UserStoriesChecklistModal
            isOpen={isUserStoriesOpen}
            onClose={() => setIsUserStoriesOpen(false)}
            language={language}
          />
        )}

        {isBugReportOpen && (
          <BugReportModal
            isOpen={isBugReportOpen}
            onClose={() => setIsBugReportOpen(false)}
            language={language}
            room={room}
            onEmergencyUnstick={() => dispatchAction('EMERGENCY_UNSTICK_RECOVERY')}
          />
        )}

        {/* Account & privacy modal */}
        <AuthProfileModal
          isOpen={isAuthProfileOpen}
          onClose={() => setIsAuthProfileOpen(false)}
          language={language}
          onOpenAutomatedQA={() => setIsAutomatedQAOpen(true)}
          onOpenFullGameReport={() => setIsFullGameReportOpen(true)}
          onOpenTestBench={() => setIsTestBenchOpen(true)}
          onOpenUserStories={() => setIsUserStoriesOpen(true)}
          onOpenAiScenarioBuilder={() => setIsAiScenarioBuilderOpen(true)}
        />

        {/* Multi-turn Gemini AI Assistant with Search Grounding & Maps Grounding */}
        <GeminiAssistantModal
          isOpen={isGeminiAssistantOpen}
          onClose={() => setIsGeminiAssistantOpen(false)}
          language={language}
        />
      </React.Suspense>

      {/* Omnipresent Floating God Table & Reference Drawer (HOST ONLY — never leak roles in PLAYER view!) */}
      {viewMode !== 'PLAYER' && (
        <GlobalGodInfoDrawer
          room={room}
          language={language}
          onOpenMatrixModal={() => {
            setActiveMatrixScenarioId(room?.scenarioId || 'classic');
            setIsMatrixModalOpen(true);
          }}
          onOpenRoleGuide={(roleId) => {
            setIsRoleGuideOpen(true);
          }}
        />
      )}

      {/* Global Live Action Feedback Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[60] px-4 py-2.5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--accent-brass)] text-[var(--text-primary)] shadow-2xl flex items-center gap-2.5 text-xs sm:text-sm font-extrabold max-w-[92vw] animate-in fade-in slide-in-from-bottom-3 duration-200"
        >
          <span className="w-2.5 h-2.5 rounded-full bg-[var(--accent-brass)] shrink-0" />
          <span className="truncate">{toastMessage}</span>
        </div>
      )}

    </div>
    </ErrorBoundary>
  );
}
