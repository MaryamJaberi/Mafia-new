import React, { useState, useEffect, useRef } from 'react';
import { 
  Crown, Smartphone, BookOpen, Globe, ArrowLeft, ArrowRight,
  Shield, Users, Sparkles, Check, QrCode, Play, Video, Cloud,
  Search, Bot, Sliders, Volume2, VolumeX, CheckCircle2, ChevronDown, Radio,
  Trash2, Lock, ShieldAlert, FileText, CheckSquare, Activity, AlertTriangle, KeyRound, Terminal
} from 'lucide-react';
import { Language, RoomState } from '../types/mafia';
import { DEFAULT_SCENARIOS } from '../utils/scenarios';
import { soundEngine } from '../utils/audioSynth';
import { auth, onAuthStateChanged, User as FirebaseUser } from '../lib/firebase';
import { isSuperAdmin, SUPER_ADMIN_EMAIL } from '../utils/authPermissions';
import { ThemeSwitcher } from './common/ThemeSwitcher';

interface HomeScreenProps {
  onOpenCreateGame: () => void;
  onQuickStartScenario?: (scenarioId: string) => void;
  onOpenJoinGame: () => void;
  onOpenScenarios: () => void;
  onOpenRuleSearch?: () => void;
  onOpenMatrixModal?: () => void;
  onOpenAiScenarioBuilder?: () => void;
  onOpenDualSimulator?: () => void;
  onOpenAuthProfile?: () => void;
  onOpenOnlineMeeting?: () => void;
  isMuted?: boolean;
  onToggleMute?: () => void;
  language: Language;
  onSelectLanguage: (lang: Language) => void;
  activeRoom?: RoomState | null;
  onReturnToActiveRoom?: () => void;
  onDeleteActiveRoom?: () => void;
  onOpenAutomatedQA?: () => void;
  onOpenFullGameReport?: () => void;
  onOpenTestBench?: () => void;
  onOpenUserStories?: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onOpenCreateGame,
  onQuickStartScenario,
  onOpenJoinGame,
  onOpenScenarios,
  onOpenRuleSearch,
  onOpenMatrixModal,
  onOpenAiScenarioBuilder,
  onOpenDualSimulator,
  onOpenAuthProfile,
  onOpenOnlineMeeting,
  isMuted = false,
  onToggleMute,
  language,
  onSelectLanguage,
  activeRoom,
  onReturnToActiveRoom,
  onDeleteActiveRoom,
  onOpenAutomatedQA,
  onOpenFullGameReport,
  onOpenTestBench,
  onOpenUserStories
}) => {
  const isEn = language === 'en';
  const isRtl = language !== 'en';
  const Arrow = isEn ? ArrowRight : ArrowLeft;

  // Single-Icon Language Selector State & Ref
  const [isLangMenuOpen, setIsLangMenuOpen] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const langMenuRef = useRef<HTMLDivElement>(null);

  // User auth state for Google Play & Cloud profile
  const [authUser, setAuthUser] = useState<FirebaseUser | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
    });
    return () => unsub();
  }, []);

  // Close language popup on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setIsLangMenuOpen(false);
      }
    };
    if (isLangMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isLangMenuOpen]);

  const languages: { code: Language; label: string; short: string; flag: string }[] = [
    { code: 'fa', label: 'فارسی', short: 'FA', flag: '🇮🇷' },
    { code: 'en', label: 'English', short: 'EN', flag: '🇬🇧' },
    { code: 'ar', label: 'العربية', short: 'AR', flag: '🇸🇦' },
    { code: 'tr', label: 'Türkçe', short: 'TR', flag: '🇹🇷' }
  ];

  const currentLangObj = languages.find(l => l.code === language) || languages[0];

  return (
    <div 
      className="min-h-screen bg-[#090b11] text-slate-100 flex flex-col justify-between p-3.5 sm:p-6 select-none overflow-x-hidden font-sans" 
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      {/* 1. Ultra-Compact, Minimal Glass Header */}
      <header className="max-w-5xl mx-auto w-full flex items-center justify-between gap-3 py-2 px-3 sm:px-4 rounded-2xl bg-[#0f121d]/85 border border-white/10 backdrop-blur-xl shadow-2xl shrink-0">
        
        {/* Brand & Identity */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 via-amber-500 to-amber-600 p-[1px] shadow-md shadow-amber-500/25 shrink-0 animate-float">
            <div className="w-full h-full bg-[#0a0c14] rounded-[11px] flex items-center justify-center text-lg">
              🎭
            </div>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h1 className="text-xs sm:text-sm font-black tracking-tight text-white whitespace-nowrap">
                {/* on phones the controls leave little room: show the short name instead of a cut-off long one */}
                <span className="sm:hidden">{isEn ? 'Mafia' : 'مافیا'}</span>
                <span className="hidden sm:inline">{isEn ? 'Mafia OS' : 'سیستم‌عامل مافیا'}</span>
              </h1>
              <span className="hidden sm:inline text-[9px] uppercase font-mono px-1.5 py-0.5 rounded-md bg-amber-500/20 text-amber-300 font-extrabold border border-amber-500/30 shrink-0">
                PRO ✨
              </span>
            </div>
            <p className="text-[10px] text-slate-400 truncate hidden xs:block">
              {isEn ? 'Smart Tournament Host Console & Player Client' : 'کنسول هوشمند مسابقات و میز بازی مافیا'}
            </p>
          </div>
        </div>

        {/* Compact Right Controls Hub */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          
          {/* Google Play / Cloud Sync Button */}
          {onOpenAuthProfile && (
            <button
              id="btn-home-google-auth"
              onClick={() => {
                soundEngine.playTick();
                onOpenAuthProfile();
              }}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-slate-200 border border-white/10 text-xs font-bold transition-all cursor-pointer group active:scale-95"
              title={authUser ? (isEn ? 'Google Account Connected' : 'حساب گوگل متصل است') : (isEn ? 'Sign in with Google / Google Play' : 'ورود با گوگل پلی و ذخیره ابری')}
            >
              {authUser?.photoURL ? (
                <img 
                  src={authUser.photoURL} 
                  alt="Google Avatar" 
                  className="w-4 h-4 rounded-full border border-amber-400/50 object-cover shrink-0" 
                  referrerPolicy="no-referrer"
                />
              ) : (
                <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                </svg>
              )}
              <span className="hidden sm:inline text-[11px]">
                {authUser ? (isEn ? 'Google Synced' : 'گوگل متصل') : (isEn ? 'Google Play' : 'گوگل پلی')}
              </span>
              <span className={`w-1.5 h-1.5 rounded-full ${authUser ? 'bg-emerald-400' : 'bg-amber-400'}`} />
            </button>
          )}

          {/* Google Meet Online Room Button */}
          {onOpenOnlineMeeting && (
            <button
              id="btn-home-google-meet"
              onClick={() => {
                soundEngine.playTick();
                onOpenOnlineMeeting();
              }}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-teal-500/10 hover:bg-teal-500/20 text-teal-300 border border-teal-500/25 text-xs font-bold transition-all cursor-pointer active:scale-95"
              title={isEn ? 'Online Video Play via Google Meet' : 'بازی آنلاین ویدیویی با Google Meet'}
            >
              <Video className="w-3.5 h-3.5 text-teal-400 shrink-0" />
              <span className="hidden md:inline text-[11px]">{isEn ? 'Google Meet' : 'گوگل میت'}</span>
            </button>
          )}

          {/* Sound Toggle */}
          {onToggleMute && (
            <button
              onClick={() => {
                soundEngine.playTick();
                onToggleMute();
              }}
              className="p-1.5 sm:px-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 border border-white/10 transition-all cursor-pointer active:scale-95"
              title={isMuted ? (isEn ? 'Unmute Sound' : 'فعال‌سازی صدا') : (isEn ? 'Mute Sound' : 'قطع صدا')}
            >
              {isMuted ? <VolumeX className="w-3.5 h-3.5 text-slate-500" /> : <Volume2 className="w-3.5 h-3.5 text-amber-400" />}
            </button>
          )}

          {/* Live 3-Theme Switcher (Velvet / Parlour / Dossier) */}
          <ThemeSwitcher language={language} compact />

          {/* SINGLE ICON Language Switcher */}
          <div className="relative" ref={langMenuRef}>
            <button
              id="btn-single-icon-language"
              onClick={() => {
                soundEngine.playTick();
                setIsLangMenuOpen(!isLangMenuOpen);
              }}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-slate-200 border border-white/10 transition-all cursor-pointer text-xs font-bold active:scale-95"
              title={isEn ? 'Change Language' : 'تغییر زبان'}
              aria-label="Language Selector"
            >
              <Globe className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="text-[10px] font-mono uppercase text-amber-300 font-extrabold">{currentLangObj.short}</span>
              <ChevronDown className={`w-3 h-3 text-slate-400 transition-transform ${isLangMenuOpen ? 'rotate-180' : ''}`} />
            </button>

            {/* Language Popover Dropdown */}
            {isLangMenuOpen && (
              <div 
                className={`absolute top-full mt-2 w-44 bg-[#121624] border border-amber-500/30 rounded-2xl p-1.5 shadow-2xl z-50 animate-in fade-in zoom-in-95 duration-150 backdrop-blur-xl ${
                  isRtl ? 'left-0 sm:left-auto sm:right-0' : 'right-0 sm:right-auto sm:left-0'
                }`}
              >
                <div className="text-[10px] font-bold text-slate-400 px-2 py-1 border-b border-white/5 mb-1">
                  {isEn ? 'Select Interface Language' : 'انتخاب زبان برنامه'}
                </div>
                <div className="space-y-0.5">
                  {languages.map((item) => (
                    <button
                      key={item.code}
                      onClick={() => {
                        soundEngine.playTick();
                        onSelectLanguage(item.code);
                        setIsLangMenuOpen(false);
                      }}
                      className={`w-full px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center justify-between transition-all cursor-pointer ${
                        language === item.code
                          ? 'bg-amber-500 text-black font-black shadow-sm'
                          : 'text-slate-300 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span className="text-sm">{item.flag}</span>
                        <span>{item.label}</span>
                      </span>
                      {language === item.code && <Check className="w-3.5 h-3.5 text-black" />}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

        </div>
      </header>

      {/* 2. Main Content Container */}
      <main className="max-w-5xl mx-auto w-full my-auto py-3 sm:py-5 space-y-4 sm:space-y-5">
        
        {/* Art Deco Velvet Hero Stage — Warm, Human, Zero-Jargon Welcome */}
        <div className="mafia-deco-frame p-5 sm:p-7 text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[var(--accent-brass-soft)] border border-[var(--border-strong)] text-xs font-extrabold text-[var(--accent-brass)]">
            <span className="w-2 h-2 rounded-full bg-[var(--accent-crimson)]" />
            <span>
              {isEn
                ? 'Your Friendly Mafia Host Co-Pilot'
                : language === 'ar'
                  ? 'مساعدك الذكي لإدارة لعبة المافيا بسهولة'
                  : language === 'tr'
                    ? 'Mafya Yöneticisi İçin Akıllı Yardımcı'
                    : 'دستیار واقعی گرداننده مافیا — حتی برای اولین بار'}
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-black text-[var(--text-primary)] tracking-tight flex items-center justify-center gap-2.5">
            <span>
              {isEn
                ? 'Host Mafia Night Without Stress'
                : language === 'ar'
                  ? 'أدِر ليلة المافيا بدون أي ارتباك'
                  : language === 'tr'
                    ? 'Stres Olmadan Mafya Gecesi Yönet'
                    : 'میز خدای مافیا؛ بی‌استرس و قدم‌به‌قدم'}
            </span>
            <span className="text-[var(--accent-brass)] text-2xl sm:text-3xl">🎭</span>
          </h2>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-xl mx-auto leading-relaxed">
            {isEn
              ? 'We tell you what to say at every step, deal anti-peek secret cards to phones, tally votes, and resolve night conflicts automatically.'
              : language === 'ar'
                ? 'نخبرك ماذا تقول في كل مرحلة، نوزّع بطاقات سرية محمية، نحسب الأصوات ونحل أحداث الليل تلقائياً.'
                : language === 'tr'
                  ? 'Her adımda ne söyleyeceğinizi gösterir, gizli kartları dağıtır, oyları ve gece çatışmalarını otomatik çözer.'
                  : 'هر مرحله دقیق می‌گوییم الان چی بگو و چه دکمه‌ای بزن؛ از پخش کارت ضدنگاه روی گوشی بچه‌ها تا محاسبه خودکار شب و رأی‌گیری.'}
          </p>
        </div>

        {/* Active Game Alert Banner — P1 Fix: only show if a real match has players or moved past empty LOBBY */}
        {activeRoom && onReturnToActiveRoom && (activeRoom.players.length > 0 || activeRoom.phase !== 'LOBBY') && (
          <div className="p-3 sm:p-3.5 rounded-2xl bg-[#131722] border border-[#e5a93c]/35 flex flex-wrap items-center justify-between gap-3 shadow-lg animate-in fade-in">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full bg-teal-400 shrink-0" />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-black text-[#e5a93c] truncate">
                    {isEn ? 'Active Game in Progress' : 'مسابقه فعال در حال اجرا'}
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-teal-500/15 text-teal-300 font-mono border border-teal-500/30">
                    LIVE
                  </span>
                </div>
                <div className="text-[11px] text-slate-300 font-mono truncate">
                  <bdi dir="ltr" className="font-tabular">{activeRoom.roomId}</bdi> · {activeRoom.phase} · {isEn ? 'Day' : 'روز'} <bdi dir="ltr" className="font-tabular">{activeRoom.dayNumber}</bdi>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {/* Delete / Terminate Running Game Button */}
              {onDeleteActiveRoom && (
                <button
                  id="btn-delete-active-game"
                  onClick={() => {
                    soundEngine.playTick();
                    setShowDeleteConfirm(true);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-rose-950/50 hover:bg-rose-900/80 text-rose-300 hover:text-white border border-rose-500/40 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 shadow-sm"
                  title={isEn ? 'Terminate & Delete Running Game' : 'حذف و ابطال مسابقه در حال اجرا'}
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                  <span>{isEn ? 'Delete Game' : 'حذف مسابقه'}</span>
                </button>
              )}

              {/* Return to Room Button */}
              <button
                id="btn-return-active-room"
                onClick={() => {
                  soundEngine.playGong();
                  onReturnToActiveRoom();
                }}
                className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black text-xs flex items-center gap-1.5 shadow-md cursor-pointer transition-all active:scale-95"
              >
                <span>{isEn ? 'Return to Room' : 'بازگشت به بازی'}</span>
                <Arrow className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* 2 Core Main Doors */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
          
          {/* Door 1: Create / Host Game */}
          <button
            id="btn-home-create-game"
            onClick={() => {
              soundEngine.playGong();
              onOpenCreateGame();
            }}
            className="group p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-[#161a29] via-[#101320] to-[#0b0d16] border border-amber-500/30 hover:border-amber-400 text-right transition-all duration-200 hover:-translate-y-1 hover:shadow-2xl hover:shadow-amber-500/15 flex flex-col justify-between cursor-pointer relative overflow-hidden active:scale-[0.98]"
            dir={isRtl ? 'rtl' : 'ltr'}
          >
            <div className="absolute top-0 right-0 w-36 h-36 bg-amber-500/10 rounded-full blur-3xl group-hover:bg-amber-500/20 transition-colors pointer-events-none" />
            
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/40 flex items-center justify-center text-2xl group-hover:scale-110 group-hover:bg-amber-500 group-hover:text-black transition-all shadow-md shrink-0">
                👑
              </div>
              <span className="text-[10px] font-extrabold text-amber-300 bg-amber-500/15 border border-amber-500/25 px-2.5 py-1 rounded-full">
                {isEn ? 'Host (God) Console' : 'کنسول گرداننده (گاد)'}
              </span>
            </div>

            <div className="space-y-2 text-right">
              <h3 className="text-lg sm:text-xl font-black text-white group-hover:text-amber-300 transition-colors flex items-center gap-2">
                <span>{isEn ? 'Host Game' : '۱. ساخت و مدیریت بازی'}</span>
                <span className="text-xs text-amber-400/80 font-normal">✨</span>
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                {isEn 
                  ? 'Select scenario, auto-balance roles, speech timer, night order checklist, and live referee tools.' 
                  : 'انتخاب سناریو، بالانس هوشمند نقش‌ها، تایمر صوتی صحبت، استعلام شب و ابزارهای داوری.'}
              </p>
              {/* Localized mini feature tags */}
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#e5a93c]/85 pt-1 font-semibold">
                <span>⏱️ {isEn ? 'Audio Timer' : 'تایمر صوتی'}</span>
                <span>·</span>
                <span>🌙 {isEn ? 'Night Engine' : 'استعلام شب'}</span>
                <span>·</span>
                <span>⚖️ {isEn ? 'Auto-Balance' : 'بالانس خودکار'}</span>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-white/[0.08] flex items-center justify-between text-xs font-black text-amber-400 group-hover:translate-x-1 transition-transform">
              <span>{isEn ? 'Launch Host Room' : 'ورود و راه‌اندازی مسابقه'}</span>
              <Arrow className="w-4 h-4" />
            </div>
          </button>

          {/* Door 2: Join Game */}
          <button
            id="btn-home-join-game"
            onClick={() => {
              soundEngine.playTick();
              onOpenJoinGame();
            }}
            className="group p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-[#10201d] via-[#0b1715] to-[#07100e] border border-emerald-500/30 hover:border-emerald-400 text-right transition-all duration-200 hover:-translate-y-1 hover:shadow-2xl hover:shadow-emerald-500/15 flex flex-col justify-between cursor-pointer relative overflow-hidden active:scale-[0.98]"
            dir={isRtl ? 'rtl' : 'ltr'}
          >
            <div className="absolute top-0 right-0 w-36 h-36 bg-emerald-500/10 rounded-full blur-3xl group-hover:bg-emerald-500/20 transition-colors pointer-events-none" />
            
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center text-2xl group-hover:scale-110 group-hover:bg-emerald-500 group-hover:text-black transition-all shadow-md shrink-0">
                📱
              </div>
              <span className="text-[10px] font-extrabold text-emerald-300 bg-emerald-500/15 border border-emerald-500/25 px-2.5 py-1 rounded-full">
                {isEn ? 'Player Seat' : 'گوشی بازیکن'}
              </span>
            </div>

            <div className="space-y-2 text-right">
              <h3 className="text-lg sm:text-xl font-black text-white group-hover:text-emerald-300 transition-colors flex items-center gap-2">
                <span>{isEn ? 'Join Game' : '۲. ورود با کد یا اسکن QR'}</span>
                <span className="text-xs text-emerald-400/80 font-normal">🚀</span>
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                {isEn
                  ? 'Scan table QR code, see secret role with anti-peek stealth mask, request challenge time, and vote live.'
                  : 'اسکن سریع بارکد اتاق، دیدن کارت نقش با قفل ضددید، درخواست وقت چالش و رأی‌گیری زنده.'}
              </p>
              {/* Localized mini feature tags */}
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-emerald-300/85 pt-1 font-semibold">
                <span>🕶️ {isEn ? 'Stealth Card' : 'کارت محرمانه'}</span>
                <span>·</span>
                <span>⚡ {isEn ? 'Challenge' : 'درخواست چالش'}</span>
                <span>·</span>
                <span>🗳️ {isEn ? 'Live Voting' : 'رأی‌گیری آنلاین'}</span>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-white/[0.08] flex items-center justify-between text-xs font-black text-emerald-400 group-hover:translate-x-1 transition-transform">
              <span>{isEn ? 'Enter Code or Camera Scan' : 'اتصال به صندلی بازی'}</span>
              <Arrow className="w-4 h-4" />
            </div>
          </button>

        </div>

        {/* Zero Cold-Start 1-Tap Quick-Start Party Strip */}
        {onQuickStartScenario && (
          <div className="mafia-card p-3.5 sm:p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-black text-[var(--accent-brass)]">
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>
                  {isEn
                    ? '1-Tap Quick Start (No Setup Needed)'
                    : language === 'ar'
                      ? 'بدء سريع بنقرة واحدة (بدون إعدادات)'
                      : language === 'tr'
                        ? 'Tek Dokunuşla Hızlı Başlat'
                        : 'شروع سریع مهمانی با یک لمس (بدون تنظیمات پیچیده)'}
                </span>
              </div>
              <span className="text-[11px] text-[var(--text-muted)]">
                {isEn ? 'Instant seats + balanced deck' : 'صندلی آماده + نقش‌های بالانس‌شده'}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {[
                { id: 'quick-compact-6', icon: '⚡', fa: 'جمع سریع ۶ نفره', en: 'Quick 6-Player', ar: 'سريع ٦ لاعبين', tr: 'Hızlı 6 Kişi' },
                { id: 'classic-10', icon: '🎭', fa: 'کلاسیک ۱۰ نفره (محبوب‌ترین)', en: 'Classic 10 (Popular)', ar: 'كلاسيكي ١٠ (الأشهر)', tr: 'Klasik 10 (Popüler)' },
                { id: 'godfather-11', icon: '🎩', fa: 'پدرخوانده ۱۱ نفره', en: 'Godfather 11', ar: 'العراب ١١', tr: 'Baba 11' },
              ].map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playGong();
                    onQuickStartScenario(preset.id);
                  }}
                  className="px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[var(--bg-elevated)] hover:border-[var(--accent-brass)] border border-[var(--border-subtle)] text-[var(--text-primary)] font-extrabold text-xs flex items-center justify-between gap-2 cursor-pointer transition-all"
                >
                  <span className="flex items-center gap-2 truncate">
                    <span className="text-base">{preset.icon}</span>
                    <span className="truncate">{preset[language] || preset.fa}</span>
                  </span>
                  <Arrow className="w-3.5 h-3.5 text-[var(--accent-brass)] shrink-0" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 3. Quick-Access Bento Grid */}
        <div>
          <div className="text-[11px] font-bold text-slate-400 px-1 mb-2.5 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>{isEn ? 'Quick Tool Suite & Tournament Details' : 'جعبه‌ابزار باحال و دسترسی سریع به امکانات'}</span>
            </span>
            <span className="text-[10px] text-slate-500 font-medium">{isEn ? 'Tap to explore' : 'یک لمس ساده ✨'}</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-2.5">
            
            {/* Tile 1: 17 Scenarios & Clash Matrix */}
            <button
              onClick={() => {
                soundEngine.playTick();
                onOpenScenarios();
              }}
              className="p-3.5 rounded-2xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.08] hover:border-cyan-500/40 text-right transition-all flex flex-col justify-between gap-2.5 group cursor-pointer active:scale-95"
              dir={isRtl ? 'rtl' : 'ltr'}
            >
              <div className="w-9 h-9 rounded-xl bg-cyan-500/15 text-cyan-400 flex items-center justify-center group-hover:scale-110 transition-transform text-lg shrink-0">
                📜
              </div>
              <div>
                <div className="text-xs font-black text-white group-hover:text-cyan-300 truncate">
                  {isEn ? `${DEFAULT_SCENARIOS.length} Scenarios` : `${DEFAULT_SCENARIOS.length.toLocaleString('fa-IR')} سناریو`}
                </div>
                <div className="text-[10px] text-slate-400 truncate mt-0.5">
                  {isEn ? 'Rules & Matrix' : 'پدرخوانده، زودیاک...'}
                </div>
              </div>
            </button>

            {/* Tile 2: Google Meet Online Call & Sync */}
            <button
              onClick={() => {
                soundEngine.playTick();
                if (onOpenOnlineMeeting) onOpenOnlineMeeting();
              }}
              className="p-3.5 rounded-2xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.08] hover:border-teal-500/40 text-right transition-all flex flex-col justify-between gap-2.5 group cursor-pointer active:scale-95"
              dir={isRtl ? 'rtl' : 'ltr'}
            >
              <div className="w-9 h-9 rounded-xl bg-teal-500/15 text-teal-400 flex items-center justify-center group-hover:scale-110 transition-transform text-lg shrink-0">
                📹
              </div>
              <div>
                <div className="text-xs font-black text-white group-hover:text-teal-300 truncate">
                  {isEn ? 'Google Meet' : 'گوگل میت آنلاین'}
                </div>
                <div className="text-[10px] text-slate-400 truncate mt-0.5">
                  {isEn ? 'Video & Voice Sync' : 'مکالمه همگام با بازی'}
                </div>
              </div>
            </button>

            {/* Tile 3: Rule Search & Disciplinary Code */}
            <button
              onClick={() => {
                soundEngine.playTick();
                if (onOpenRuleSearch) onOpenRuleSearch();
              }}
              className="p-3.5 rounded-2xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.08] hover:border-amber-500/40 text-right transition-all flex flex-col justify-between gap-2.5 group cursor-pointer active:scale-95"
              dir={isRtl ? 'rtl' : 'ltr'}
            >
              <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center group-hover:scale-110 transition-transform text-lg shrink-0">
                🔎
              </div>
              <div>
                <div className="text-xs font-black text-white group-hover:text-amber-300 truncate">
                  {isEn ? 'Rulebook Search' : 'جستجوی قوانین'}
                </div>
                <div className="text-[10px] text-slate-400 truncate mt-0.5">
                  {isEn ? 'FAQ & Disciplinary' : 'آیین‌نامه و شبهات'}
                </div>
              </div>
            </button>

            {/* Tile 4: AI Scenario Builder (Admin-only — prevents premature login wall for ordinary users) */}
            {isSuperAdmin(authUser) && (
              <button
                onClick={() => {
                  soundEngine.playTick();
                  if (onOpenAiScenarioBuilder) onOpenAiScenarioBuilder();
                }}
                className="p-3.5 rounded-2xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.08] hover:border-purple-500/40 text-start transition-all flex flex-col justify-between gap-2.5 group cursor-pointer active:scale-95"
                dir={isRtl ? 'rtl' : 'ltr'}
              >
                <div className="w-9 h-9 rounded-xl bg-purple-500/15 text-purple-400 flex items-center justify-center group-hover:scale-110 transition-transform text-lg shrink-0">
                  🤖
                </div>
                <div>
                  <div className="text-xs font-black text-white group-hover:text-purple-300 truncate">
                    {isEn ? 'AI Builder' : 'طراح هوشمند AI'}
                  </div>
                  <div className="text-[10px] text-slate-400 truncate mt-0.5">
                    {isEn ? 'Scenario Balance' : 'تحلیل بالانس نقش‌ها'}
                  </div>
                </div>
              </button>
            )}

            {/* Tile 5: Dual Simulator */}
            <button
              onClick={() => {
                soundEngine.playTick();
                if (onOpenDualSimulator) onOpenDualSimulator();
              }}
              className="p-3.5 rounded-2xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.08] hover:border-indigo-500/40 text-right transition-all flex flex-col justify-between gap-2.5 group cursor-pointer active:scale-95"
              dir={isRtl ? 'rtl' : 'ltr'}
            >
              <div className="w-9 h-9 rounded-xl bg-indigo-500/15 text-indigo-400 flex items-center justify-center group-hover:scale-110 transition-transform text-lg shrink-0">
                🎮
              </div>
              <div>
                <div className="text-xs font-black text-white group-hover:text-indigo-300 truncate">
                  {isEn ? 'Dual Simulator' : 'شبیه‌ساز مسابقه'}
                </div>
                <div className="text-[10px] text-slate-400 truncate mt-0.5">
                  {isEn ? 'Host + Player live' : 'تست همزمان دو پنل'}
                </div>
              </div>
            </button>

            {/* Tile 6: Google Play & Cloud Saves */}
            <button
              onClick={() => {
                soundEngine.playTick();
                if (onOpenAuthProfile) onOpenAuthProfile();
              }}
              className="p-3.5 rounded-2xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.08] hover:border-amber-500/40 text-right transition-all flex flex-col justify-between gap-2.5 group cursor-pointer active:scale-95"
              dir={isRtl ? 'rtl' : 'ltr'}
            >
              <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center group-hover:scale-110 transition-transform text-lg shrink-0">
                ☁️
              </div>
              <div>
                <div className="text-xs font-black text-white group-hover:text-amber-300 truncate">
                  {isEn ? 'Cloud & Saves' : 'ذخیره ابری گوگل'}
                </div>
                <div className="text-[10px] text-slate-400 truncate mt-0.5">
                  {isEn ? 'Firestore sync' : 'پشتیبان مسابقات'}
                </div>
              </div>
            </button>

          </div>
        </div>

        {/* 4. Exclusive Super Admin & Game Content / Test Results Panel (Revealed ONLY to m.jaberi1212@gmail.com) */}
        {authUser && isSuperAdmin(authUser) && (
          <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-br from-[#0e121e] via-[#090c14] to-[#07090f] border-2 border-amber-500/30 shadow-2xl relative overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-amber-500 to-transparent" />
            
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0 shadow-inner text-xl">
                  🕵️‍♂️
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm sm:text-base font-black text-white">
                      {isEn ? 'Classified Super Admin & Content Management Center' : 'کنسول اختصاصی مدیر کل • مدیریت محتوا و آزمون‌ها'}
                    </h3>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-mono font-bold">
                      CLEARANCE 5
                    </span>
                  </div>
                  <p className="text-xs text-amber-400/90 mt-0.5 font-mono">
                    {isEn ? `Welcome back, ${authUser.email}` : `خوش آمدید، ${authUser.email}`}
                  </p>
                </div>
              </div>

              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold font-mono">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>AUTHORIZED: JABERI</span>
              </div>
            </div>

            <div className="space-y-3">
              <div className="text-xs text-emerald-400 font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{isEn ? 'Super Admin Clearance active. Full test results and game content management unlocked:' : 'دسترسی اختصاصی اکانت شما فعال شد. مشاهده نتایج تست‌ها و مدیریت محتوای بازی:'}</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
                {/* 1. Automated QA */}
                <button
                  id="btn-admin-qa-suite"
                  onClick={() => {
                    soundEngine.playTick();
                    if (onOpenAutomatedQA) onOpenAutomatedQA();
                  }}
                  className="p-3 rounded-2xl bg-black/40 hover:bg-amber-500/10 border border-white/10 hover:border-amber-500/40 text-right transition-all flex flex-col justify-between gap-2 group cursor-pointer active:scale-95"
                  dir={isRtl ? 'rtl' : 'ltr'}
                >
                  <Activity className="w-5 h-5 text-amber-400 group-hover:scale-110 transition-transform" />
                  <div>
                    <div className="text-xs font-black text-white group-hover:text-amber-300 truncate">
                      {isEn ? 'Automated QA' : 'آزمون‌های خودکار QA'}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">
                      {isEn ? 'Full Test Suite' : 'تست جامع ۱۰۰ سناریو'}
                    </div>
                  </div>
                </button>

                {/* 2. Full Game Test Report */}
                <button
                  id="btn-admin-full-report"
                  onClick={() => {
                    soundEngine.playTick();
                    if (onOpenFullGameReport) onOpenFullGameReport();
                  }}
                  className="p-3 rounded-2xl bg-black/40 hover:bg-emerald-500/10 border border-white/10 hover:border-emerald-500/40 text-right transition-all flex flex-col justify-between gap-2 group cursor-pointer active:scale-95"
                  dir={isRtl ? 'rtl' : 'ltr'}
                >
                  <FileText className="w-5 h-5 text-emerald-400 group-hover:scale-110 transition-transform" />
                  <div>
                    <div className="text-xs font-black text-white group-hover:text-emerald-300 truncate">
                      {isEn ? 'Full Test Report' : 'گزارش تست ۱۸ نفره'}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">
                      {isEn ? 'Simulation logs' : 'لاگ و جدول رویدادها'}
                    </div>
                  </div>
                </button>

                {/* 3. Multiplayer Test Bench */}
                <button
                  id="btn-admin-test-bench"
                  onClick={() => {
                    soundEngine.playTick();
                    if (onOpenTestBench) onOpenTestBench();
                  }}
                  className="p-3 rounded-2xl bg-black/40 hover:bg-cyan-500/10 border border-white/10 hover:border-cyan-500/40 text-right transition-all flex flex-col justify-between gap-2 group cursor-pointer active:scale-95"
                  dir={isRtl ? 'rtl' : 'ltr'}
                >
                  <Terminal className="w-5 h-5 text-cyan-400 group-hover:scale-110 transition-transform" />
                  <div>
                    <div className="text-xs font-black text-white group-hover:text-cyan-300 truncate">
                      {isEn ? 'Test Bench' : 'میز تست و بات‌ها'}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">
                      {isEn ? 'Multiplayer bots' : 'شبیه‌سازی چندنفره'}
                    </div>
                  </div>
                </button>

                {/* 4. User Stories */}
                <button
                  id="btn-admin-user-stories"
                  onClick={() => {
                    soundEngine.playTick();
                    if (onOpenUserStories) onOpenUserStories();
                  }}
                  className="p-3 rounded-2xl bg-black/40 hover:bg-indigo-500/10 border border-white/10 hover:border-indigo-500/40 text-right transition-all flex flex-col justify-between gap-2 group cursor-pointer active:scale-95"
                  dir={isRtl ? 'rtl' : 'ltr'}
                >
                  <CheckSquare className="w-5 h-5 text-indigo-400 group-hover:scale-110 transition-transform" />
                  <div>
                    <div className="text-xs font-black text-white group-hover:text-indigo-300 truncate">
                      {isEn ? 'User Stories' : 'داستان‌های کاربری'}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">
                      {isEn ? 'Feature Checklist' : 'چک‌لیست فیچرها'}
                    </div>
                  </div>
                </button>

                {/* 5. AI Scenario & Content Architect */}
                <button
                  id="btn-admin-ai-scenario"
                  onClick={() => {
                    soundEngine.playTick();
                    if (onOpenAiScenarioBuilder) onOpenAiScenarioBuilder();
                  }}
                  className="p-3 rounded-2xl bg-black/40 hover:bg-purple-500/10 border border-white/10 hover:border-purple-500/40 text-right transition-all flex flex-col justify-between gap-2 group cursor-pointer active:scale-95"
                  dir={isRtl ? 'rtl' : 'ltr'}
                >
                  <Bot className="w-5 h-5 text-purple-400 group-hover:scale-110 transition-transform" />
                  <div>
                    <div className="text-xs font-black text-white group-hover:text-purple-300 truncate">
                      {isEn ? 'AI Content Architect' : 'مدیریت محتوای سناریو'}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">
                      {isEn ? 'Scenario builder' : 'طراحی سناریو با Gemini'}
                    </div>
                  </div>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 5. Feature Highlights (Clean unboxed text metadata with separators) */}
        <div className="py-2.5 px-4 rounded-2xl bg-white/[0.02] border border-white/5 flex flex-wrap items-center justify-center sm:justify-between gap-3 text-[11px] text-slate-400 font-medium">
          <div className="flex items-center gap-1.5">
            <span className="text-sm">🕶️</span>
            <span>{isEn ? 'Anti-Peeking Stealth Privacy Filter' : 'حفاظت محرمانه دید کارت با قفل دیجیتال'}</span>
          </div>
          <span className="hidden sm:inline text-slate-700">·</span>
          <div className="flex items-center gap-1.5">
            <span className="text-sm">⚡</span>
            <span>{isEn ? 'Real-Time SSE Sync & Offline Resilient' : 'همگام‌سازی بلادرنگ رویدادها و تایمر هماهنگ'}</span>
          </div>
          <span className="hidden sm:inline text-slate-700">·</span>
          <div className="flex items-center gap-1.5">
            <span className="text-sm">🏆</span>
            <span>{isEn ? 'Official 10-21 Player Tournament Ready' : 'پشتیبانی از مسابقات ۱۰ تا ۲۱ نفره رسمی'}</span>
          </div>
        </div>

      </main>

      {/* 6. Minimalist Footer */}
      <footer className="max-w-5xl mx-auto w-full py-2.5 text-center border-t border-white/5 text-[11px] text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-1.5 shrink-0">
        <span>
          {isEn 
            ? 'Mafia God Tournament Operating System • Official Version' 
            : 'سیستم‌عامل داوری و مسابقات مافیا • نگارش رسمی و هوشمند'}
        </span>
        <div className="flex items-center gap-3 font-mono text-[10px] text-slate-400">
          <span className="flex items-center gap-1.5 text-emerald-400 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>Google Play & Meet Ready</span>
          </span>
          <span>v2.5.0</span>
        </div>
      </footer>

      {/* Delete / Terminate Running Game Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-150">
          <div className="relative w-full max-w-md bg-[#0a0c14] border-2 border-rose-500/50 rounded-3xl p-6 sm:p-7 shadow-2xl shadow-rose-950/70 overflow-hidden text-right" dir={isRtl ? 'rtl' : 'ltr'}>
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-rose-500 to-transparent" />
            <div className="flex items-start gap-4 mb-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400 shrink-0">
                <Trash2 className="w-6 h-6 animate-pulse" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black text-white">
                  {isEn ? 'Terminate & Delete Running Game?' : 'ابطال و حذف مسابقه در حال اجرا؟'}
                </h3>
                <p className="text-xs text-rose-400/90 font-mono font-bold mt-1">
                  {isEn ? `Room: ${activeRoom?.roomId}` : `کد اتاق: ${activeRoom?.roomId}`}
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed mb-6 bg-white/[0.03] p-3.5 rounded-2xl border border-white/5">
              {isEn 
                ? 'Are you sure you want to terminate and delete this ongoing match? All player connections, assigned secret roles, and live states will be completely purged from server memory.'
                : 'آیا از حذف و ابطال کامل این مسابقه در حال اجرا اطمینان دارید؟ تمام اتصال‌های بازیکنان، نقش‌های محرمانه تخصیص‌داده‌شده و وضعیت‌های فعال به صورت کامل از حافظه سرور پاک خواهند شد.'}
            </p>
            <div className="flex items-center gap-3">
              <button
                id="btn-confirm-delete-game"
                onClick={() => {
                  soundEngine.playGong();
                  setShowDeleteConfirm(false);
                  if (onDeleteActiveRoom) onDeleteActiveRoom();
                }}
                className="flex-1 py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs transition-all shadow-lg shadow-rose-950/50 cursor-pointer active:scale-95"
              >
                {isEn ? 'Yes, Terminate & Delete' : 'تأیید و حذف قطعی مسابقه'}
              </button>
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="py-3 px-5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white font-bold text-xs transition-all cursor-pointer"
              >
                {isEn ? 'Cancel' : 'انصراف'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
