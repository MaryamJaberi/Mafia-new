import React, { useState, useMemo } from 'react';
import { 
  Crown, Users, Sparkles, BookOpen, Shield, ArrowRight, ArrowLeft, 
  Check, Plus, Minus, HelpCircle, Copy, Share2, AlertCircle, 
  Bot, RefreshCw, Moon, Sun, Info, Trash2, Send
} from 'lucide-react';
import { DEFAULT_SCENARIOS, ROLE_DEFINITIONS, balanceScenarioRoles } from '../../utils/scenarios';
import { getLocalizedRoleName } from '../../utils/scenarioLocalization';
import { isRtlLanguage } from '../../utils/translations';
import { RoleId, Scenario, Language, DeckRoleItem } from '../../types/mafia';
import { soundEngine } from '../../utils/audioSynth';
import QRCode from 'qrcode';

interface GameCreatorScreenProps {
  onBackToHome: () => void;
  onGameCreated: (params: {
    scenarioId: string;
    totalSeats: number;
    deckRoles: DeckRoleItem[];
    prefilledNames: string[];
    firstNightAwakeRoles: RoleId[];
    gameLanguage: Language;
    hostName: string;
  }) => Promise<{ roomId: string; joinToken: string }>;
  onProceedToConsole?: () => void;
  language: Language;
  onSelectLanguage: (lang: Language) => void;
}

export const GameCreatorScreen: React.FC<GameCreatorScreenProps> = ({
  onBackToHome,
  onGameCreated,
  onProceedToConsole,
  language,
  onSelectLanguage
}) => {
  const isEn = language === 'en';
  const isRtl = isRtlLanguage(language);
  const Arrow = isRtl ? ArrowLeft : ArrowRight;

  // 1. Scenario Selection
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>('classic-10');
  const activeScenario = useMemo(() => {
    return DEFAULT_SCENARIOS.find(s => s.id === selectedScenarioId) || DEFAULT_SCENARIOS[0];
  }, [selectedScenarioId]);

  // 2. Total Seats Count (auto-rebalances deck when changed so 6p/7p/10p/12p/15p are always valid!)
  const [totalSeats, setTotalSeats] = useState<number>(activeScenario.recommendedPlayerCount || 10);
  const [showAdvancedSetup, setShowAdvancedSetup] = useState<boolean>(false);

  const rebuildDeckForSeats = (scenario: Scenario, seats: number) => {
    const balanced = balanceScenarioRoles(scenario.roles, seats, scenario.id);
    setCustomDeck(balanced.map((r, i) => ({
      id: `deck_${Date.now()}_${i}_${r}`,
      roleId: r
    })));
  };

  // When scenario changes, update default total seats & balanced deck
  const handleSelectScenario = (scenario: Scenario) => {
    soundEngine.playTick();
    setSelectedScenarioId(scenario.id);
    const nextSeats = scenario.recommendedPlayerCount || scenario.roles.length;
    setTotalSeats(nextSeats);
    rebuildDeckForSeats(scenario, nextSeats);
  };

  const handleChangeSeats = (nextSeats: number) => {
    const clamped = Math.max(6, Math.min(25, nextSeats));
    soundEngine.playTick();
    setTotalSeats(clamped);
    rebuildDeckForSeats(activeScenario, clamped);
  };

  // 3. Custom Deck Items
  const [customDeck, setCustomDeck] = useState<DeckRoleItem[]>(() => {
    const sc = DEFAULT_SCENARIOS.find(s => s.id === 'classic-10') || DEFAULT_SCENARIOS[0];
    return sc.roles.map((r, i) => ({
      id: `deck_${Date.now()}_${i}_${r}`,
      roleId: r
    }));
  });

  // 4. Pre-filled player names
  const [prefilledText, setPrefilledText] = useState<string>('');

  // 5. First Night Wake-up Rule
  // Default: Intro Night is dark/silent. Meaningful roles like Bartender, Detective/Researcher can be checked.
  const [firstNightAwakeRoles, setFirstNightAwakeRoles] = useState<RoleId[]>(['BARTENDER', 'PSYCHOLOGIST']);

  // 6. AI Balance Advisor State (ONLY available in this setup phase)
  const [aiQuestion, setAiQuestion] = useState<string>(
    language === 'en' ? 'Is this role combination balanced for the selected player count?' : 'آیا ترکیب این نقش‌ها برای تعداد بازیکنان انتخابی متعادل است؟'
  );
  const [aiAnswer, setAiAnswer] = useState<string | null>(null);
  const [isAiLoading, setIsAiLoading] = useState<boolean>(false);

  // 7. Created Game Info
  const [createdRoomInfo, setCreatedRoomInfo] = useState<{ roomId: string; joinToken: string; joinUrl: string; qrDataUrl: string } | null>(null);
  const [isCreating, setIsCreating] = useState<boolean>(false);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);

  // Deck counts
  const mafiaCount = customDeck.filter(d => ROLE_DEFINITIONS[d.roleId]?.affiliation === 'MAFIA').length;
  const citizenCount = customDeck.filter(d => ROLE_DEFINITIONS[d.roleId]?.affiliation === 'CITIZEN').length;
  const independentCount = customDeck.filter(d => ROLE_DEFINITIONS[d.roleId]?.affiliation === 'INDEPENDENT').length;

  // Add role to deck
  const handleAddRoleToDeck = (roleId: RoleId) => {
    soundEngine.playTick();
    setCustomDeck(prev => [...prev, { id: `deck_${Date.now()}_${roleId}`, roleId }]);
  };

  // Remove role from deck
  const handleRemoveRoleFromDeck = (index: number) => {
    soundEngine.playTick();
    setCustomDeck(prev => prev.filter((_, i) => i !== index));
  };

  // Toggle first night wake-up
  const toggleFirstNightRole = (roleId: RoleId) => {
    soundEngine.playTick();
    setFirstNightAwakeRoles(prev => 
      prev.includes(roleId) ? prev.filter(r => r !== roleId) : [...prev, roleId]
    );
  };

  // Deterministic local tournament balance analyzer (accurate both offline & on GitHub Pages)
  const buildLocalBalanceReport = (): string => {
    const ratio = customDeck.length > 0 ? Math.round((mafiaCount / customDeck.length) * 100) : 0;
    const hasDoc = customDeck.some(d => d.roleId === 'DOCTOR' || d.roleId === 'DOCTOR_WATSON');
    const hasDet = customDeck.some(d => d.roleId === 'DETECTIVE');
    const warnings: string[] = [];

    if (customDeck.length !== totalSeats) {
      warnings.push(
        isEn
          ? `⚠️ Deck has ${customDeck.length} cards for ${totalSeats} seats — adjust cards or seats to match.`
          : `⚠️ تعداد کارت‌های دک (${customDeck.length}) با تعداد صندلی‌ها (${totalSeats}) برابر نیست.`
      );
    }
    if (mafiaCount === 0) {
      warnings.push(isEn ? '⚠️ No Mafia in deck! Add at least 1 Mafia role.' : '⚠️ هیچ نقش مافیایی در دک نیست! حداقل ۱ مافیا اضافه کن.');
    } else if (mafiaCount >= citizenCount + independentCount) {
      warnings.push(isEn ? '⚠️ Mafia count is too high (instant Mafia win!). Reduce Mafia roles.' : '⚠️ تعداد مافیا خیلی زیاد است (برد فوری مافیا!). تعداد مافیا را کم کن.');
    } else if (ratio < 24 || ratio > 38) {
      warnings.push(
        isEn
          ? `⚠️ Mafia share is ${ratio}% (ideal tournament range is 25%–35%).`
          : `⚠️ سهم مافیا ${ratio}٪ است (نسبت استاندارد تورنمنت بین ۲۵ تا ۳۵ درصد است).`
      );
    }
    if (!hasDoc) {
      warnings.push(isEn ? '💡 Tip: Adding a Doctor gives Town fair night-save defense.' : '💡 پیشنهاد: افزودن پزشک (دکتر) تعادل دفاعی شهر را بهتر می‌کند.');
    }
    if (!hasDet && totalSeats >= 8) {
      warnings.push(isEn ? '💡 Tip: Adding a Detective helps Town gather night information.' : '💡 پیشنهاد: افزودن کارآگاه برای میزهای ۸ نفر به بالا توصیه می‌شود.');
    }

    if (warnings.length === 0) {
      return isEn
        ? `✅ Balanced Tournament Deck (${totalSeats} seats: ${mafiaCount} Mafia [${ratio}%], ${citizenCount} Town${independentCount ? `, ${independentCount} Independent` : ''}). Ready to play!`
        : `✅ ترکیب دک کاملاً متعادل و استاندارد است (${totalSeats} صندلی: ${mafiaCount} مافیا [${ratio}٪]، ${citizenCount} شهروند${independentCount ? `، ${independentCount} مستقل` : ''}). آمادهٔ شروع بازی است!`;
    }
    return warnings.join('\n');
  };

  // Balance Advisor Consultation (instant real analysis on static hosting; optional AI on backend)
  const handleAskAiBalance = async () => {
    setIsAiLoading(true);
    setAiAnswer(null);
    soundEngine.playTick();

    if (import.meta.env.VITE_STATIC_HOSTING === 'true') {
      setAiAnswer(buildLocalBalanceReport());
      setIsAiLoading(false);
      return;
    }

    try {
      const prompt = isEn
        ? `Scenario: ${activeScenario.name}, Seats: ${totalSeats}, Mafia: ${mafiaCount}, Town: ${citizenCount}, Independent: ${independentCount}. Question: ${aiQuestion}`
        : `سناریو: ${activeScenario.name}، نفرات: ${totalSeats}، مافیا: ${mafiaCount}، شهروند: ${citizenCount}، مستقل: ${independentCount}. پرسش: ${aiQuestion}`;

      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [{ role: 'user', content: prompt }],
          taskType: 'complex',
        })
      });

      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const data = await res.json();
        setAiAnswer(data.reply || buildLocalBalanceReport());
      } else {
        setAiAnswer(buildLocalBalanceReport());
      }
    } catch {
      setAiAnswer(buildLocalBalanceReport());
    } finally {
      setIsAiLoading(false);
    }
  };

  // Submit & Create Game
  const handleCreateGame = async () => {
    soundEngine.playGong();
    setIsCreating(true);

    const prefilledNames = prefilledText
      .split(/[\n,،]+/)
      .map(s => s.trim())
      .filter(s => s.length > 0);

    try {
      const result = await onGameCreated({
        scenarioId: selectedScenarioId,
        totalSeats,
        deckRoles: customDeck,
        prefilledNames,
        firstNightAwakeRoles,
        gameLanguage: language,
        hostName: isEn ? 'Game Master' : 'گرداننده مسابقه'
      });

      const joinUrl = `${window.location.origin}${window.location.pathname}?join=${result.roomId}&token=${result.joinToken}`;
      const qrDataUrl = await QRCode.toDataURL(joinUrl, {
        width: 300,
        margin: 2,
        color: { dark: '#ffffff', light: '#09090c' }
      });

      setCreatedRoomInfo({
        roomId: result.roomId,
        joinToken: result.joinToken,
        joinUrl,
        qrDataUrl
      });
    } catch (e) {
      console.error(e);
    } finally {
      setIsCreating(false);
    }
  };

  const copyLink = () => {
    if (!createdRoomInfo) return;
    navigator.clipboard.writeText(createdRoomInfo.joinUrl);
    setCopiedLink(true);
    soundEngine.playTick();
    setTimeout(() => setCopiedLink(false), 2500);
  };

  // If room has been created, show the created room confirmation card
  if (createdRoomInfo) {
    return (
      <div className="min-h-screen bg-[#0b0d12] text-[#f4f6fa] flex flex-col justify-center items-center p-4 sm:p-8" dir={isRtl ? 'rtl' : 'ltr'}>
        <div className="w-full max-w-xl bg-[#131722] border border-[#e5a93c]/40 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 text-center">
          
          <div className="w-16 h-16 rounded-3xl bg-[#e5a93c]/20 text-[#e5a93c] border border-[#e5a93c]/30 flex items-center justify-center mx-auto text-3xl">
            🎉
          </div>

          <div className="space-y-1">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#e5a93c]/10 text-[#e5a93c] border border-[#e5a93c]/25">
              {isEn ? 'Game Created Successfully' : 'بازی با موفقیت ساخته شد'}
            </span>
            <h2 className="text-2xl font-black text-white">
              {isEn ? 'Room Code: ' : 'کد اختصاصی بازی: '}
              <bdi dir="ltr" className="font-mono font-tabular text-[#e5a93c] text-3xl tracking-widest">{createdRoomInfo.roomId}</bdi>
            </h2>
            <p className="text-xs text-slate-400">
              {isEn
                ? 'This code and link remain valid until game completion. Empty seats during the match are also filled via this link.'
                : 'این کد و لینک تا پایان همین بازی معتبر می‌مانند. صندلی خالی وسط بازی نیز با همین کد و لینک پر می‌شود.'}
            </p>
          </div>

          {/* QR Code */}
          {createdRoomInfo.qrDataUrl && (
            <div className="inline-block p-3 rounded-2xl bg-black border border-white/10 shadow-inner">
              <img src={createdRoomInfo.qrDataUrl} alt="Room QR" className="w-44 h-44 rounded-xl mx-auto" />
            </div>
          )}

          {/* Copyable Box */}
          <div className="flex items-center gap-2 p-3 rounded-2xl bg-[#0b0d12] border border-white/10 text-xs font-mono text-slate-300">
            <span className="truncate flex-1 text-left" dir="ltr">{createdRoomInfo.joinUrl}</span>
            <button
              onClick={copyLink}
              className="px-4 py-2 min-h-[40px] rounded-xl bg-[#e5a93c] hover:brightness-110 text-[#0b0d12] font-extrabold text-xs flex items-center gap-1.5 shrink-0 transition-all cursor-pointer"
            >
              {copiedLink ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copiedLink ? (isEn ? 'Copied!' : 'کپی شد') : (isEn ? 'Copy Link' : 'کپی لینک')}</span>
            </button>
          </div>

          {/* Proceed Button (P0 Fix: navigates cleanly without window.location.reload wiping the room!) */}
          <button
            onClick={() => {
              soundEngine.playTick();
              if (onProceedToConsole) {
                onProceedToConsole();
              } else {
                onBackToHome();
              }
            }}
            className="ui-btn-primary w-full py-4 text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>{isEn ? 'Enter Waiting Room & God Console' : 'ورود به اتاق انتظار و میز گرداننده'}</span>
            <Arrow className="w-5 h-5" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b0d12] text-[#f4f6fa] p-4 sm:p-8 font-sans selection:bg-[#e5a93c] selection:text-[#0b0d12]" dir={isRtl ? 'rtl' : 'ltr'}>
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* Top Bar with Back Button */}
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
          <button
            onClick={() => {
              soundEngine.playTick();
              onBackToHome();
            }}
            className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 hover:text-white text-xs font-bold border border-white/[0.08] cursor-pointer transition-all active:scale-95"
          >
            <Arrow className="w-4 h-4" />
            <span>{isEn ? 'Back to Home' : 'بازگشت به صفحه اول'}</span>
          </button>

          <div className="text-center">
            <h1 className="text-lg font-black text-white flex items-center gap-2 justify-center">
              <Crown className="w-5 h-5 text-amber-400" />
              <span>{isEn ? 'Game Creation (God / Host)' : 'ساخت بازی — کنسول گرداننده (خدا)'}</span>
            </h1>
            <p className="text-[11px] text-amber-400/90 font-medium">
              {isEn 
                ? 'Host does not have a seat, does not have a role, and does not vote. Host is solely the narrator.' 
                : 'خدا نقش ندارد، صندلی ندارد، رأی نمی‌دهد. فقط گرداننده و داور بی‌طرف است.'}
            </p>
          </div>

          <div className="w-24 text-left sm:text-right text-xs font-bold text-slate-400">
            <span>{totalSeats} {isEn ? 'Seats' : 'صندلی'}</span>
          </div>
        </div>

        {/* 1. Scenario Selector & Table */}
        <div className="p-6 rounded-3xl bg-[#0f121d] border border-white/[0.08] space-y-4 shadow-xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold">
                {isEn ? '1' : '۱'}
              </div>
              <h2 className="text-base font-black text-white">
                {isEn ? '1. Select Scenario & Scenario Table' : '۱. انتخاب سناریو و جدول نقش‌ها'}
              </h2>
            </div>
            <span className="text-xs text-slate-400">
              {DEFAULT_SCENARIOS.length} {isEn ? 'Presets available' : 'سناریوی آماده'}
            </span>
          </div>

          {/* Scenario Chips Carousel */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {DEFAULT_SCENARIOS.map(sc => (
              <button
                key={sc.id}
                onClick={() => handleSelectScenario(sc)}
                className={`p-3 rounded-2xl border text-right transition-all cursor-pointer active:scale-95 ${
                  selectedScenarioId === sc.id
                    ? 'bg-amber-500/15 border-amber-400 text-white shadow-md'
                    : 'bg-[#151928] border-white/5 text-slate-400 hover:border-white/20 hover:text-slate-200'
                }`}
              >
                <div className="text-xs font-black truncate">{sc.name}</div>
                <div className="text-[10px] text-slate-400 mt-1 flex items-center justify-between">
                  <span>{sc.recommendedPlayerCount} {isEn ? 'players' : 'نفر'}</span>
                  <span className="px-1.5 py-0.5 rounded bg-black/40 text-amber-300 font-mono text-[9px]">{sc.tag ? (isEn && sc.tag === 'رسمی' ? 'Official' : sc.tag) : (isEn ? 'Official' : 'رسمی')}</span>
                </div>
              </button>
            ))}
          </div>

          {/* Active Scenario Card & Table */}
          <div className="p-4 rounded-2xl bg-black/40 border border-white/5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-black text-amber-300">{activeScenario.name}</h3>
                <p className="text-xs text-zinc-400 mt-0.5">{activeScenario.description}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="px-2.5 py-1 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-400 text-xs font-bold">
                  {mafiaCount} {isEn ? 'Mafia' : 'مافیا'}
                </span>
                <span className="px-2.5 py-1 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-400 text-xs font-bold">
                  {citizenCount} {isEn ? 'Citizen' : 'شهروند'}
                </span>
                {independentCount > 0 && (
                  <span className="px-2.5 py-1 rounded-xl bg-purple-950/60 border border-purple-500/40 text-purple-400 text-xs font-bold">
                    {independentCount} {isEn ? 'Independent' : 'مستقل'}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* 2. Seat Capacity Counter (auto-rebalances roles!) */}
        <div className="p-5 rounded-3xl bg-[#0f121d] border border-white/[0.08] space-y-3 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold">
                {isEn ? '2' : '۲'}
              </div>
              <div>
                <h2 className="text-base font-black text-white">
                  {isEn ? 'Table Player Count' : '۲. تعداد بازیکنان دور میز'}
                </h2>
                <p className="text-xs text-slate-400">
                  {isEn ? 'Roles auto-balance whenever you change player count' : 'با کم و زیاد کردن نفرات، نقش‌ها خودکار بالانس می‌شوند'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 bg-black/60 p-2 rounded-2xl border border-white/10">
              <button
                onClick={() => handleChangeSeats(totalSeats - 1)}
                className="w-9 h-9 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white flex items-center justify-center cursor-pointer transition-colors font-bold active:scale-95"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-12 text-center text-xl font-black text-amber-400 font-mono">
                {totalSeats}
              </span>
              <button
                onClick={() => handleChangeSeats(totalSeats + 1)}
                className="w-9 h-9 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white flex items-center justify-center cursor-pointer transition-colors font-bold active:scale-95"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* 3. Pre-filled Names List (Optional — compact) */}
        <div className="p-5 rounded-3xl bg-[#0f121d] border border-white/[0.08] space-y-3 shadow-xl">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold">
              {isEn ? '3' : '۳'}
            </div>
            <div>
              <h2 className="text-base font-black text-white">
                {isEn ? 'Player Names (Optional)' : '۳. اسامی بازیکنان (اختیاری)'}
              </h2>
              <p className="text-xs text-slate-400">
                {isEn ? 'Leave empty for quick numbered seats, or separate names with commas' : 'اگر خالی بگذاری صندلی‌ها خودکار شماره‌گذاری می‌شوند.'}
              </p>
            </div>
          </div>

          <textarea
            value={prefilledText}
            onChange={(e) => setPrefilledText(e.target.value)}
            rows={2}
            placeholder={isEn ? "Alice, Bob, Charlie, David..." : "مثال: علی، سارا، رضا، مریم، کیان، نیما..."}
            className="w-full p-3 rounded-2xl bg-black/50 border border-white/10 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-amber-500/60"
          />
        </div>

        {/* PRIMARY ACTION BUTTON right after the 3 core steps (Zero Cold-Start Scrolling!) */}
        <div className="pt-1">
          <button
            onClick={handleCreateGame}
            disabled={isCreating}
            className="w-full py-4 sm:py-5 rounded-3xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-black font-black text-base shadow-2xl shadow-amber-500/30 flex items-center justify-center gap-3 transition-all cursor-pointer disabled:opacity-60"
          >
            {isCreating ? (
              <>
                <RefreshCw className="w-5 h-5 animate-spin" />
                <span>{isEn ? 'Creating room...' : 'در حال ساخت اتاق و کد اختصاصی...'}</span>
              </>
            ) : (
              <>
                <Crown className="w-6 h-6" />
                <span>{isEn ? `Create ${totalSeats}-Player Game` : `ساخت بازی ${totalSeats} نفره`}</span>
              </>
            )}
          </button>
        </div>

        {/* Progressive Disclosure: Collapsible Advanced Setup (Deck Editor, Night 1 Awake, Balance Check) */}
        <div className="rounded-3xl bg-[#0f121d] border border-white/[0.08] overflow-hidden">
          <button
            type="button"
            onClick={() => {
              soundEngine.playTick();
              setShowAdvancedSetup(prev => !prev);
            }}
            className="w-full px-5 py-3.5 flex items-center justify-between text-xs font-bold text-slate-300 hover:text-amber-300 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>{isEn ? 'Advanced Setup (Custom Deck, Night 1 Rules & Balance Check)' : 'تنظیمات پیشرفته (ویرایش دستی دک، بیدارهای شب اول، بررسی تعادل)'}</span>
            </span>
            <span className="text-amber-400 font-black">{showAdvancedSetup ? '▲' : '▼'}</span>
          </button>

          {showAdvancedSetup && (
            <div className="p-5 pt-2 space-y-5 border-t border-white/[0.06]">
              {/* Deck & Counterpart Roles Inspection */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black text-white">
                    {isEn ? 'Deck Roles' : 'کارت‌های دک بازی'}
                  </h3>
                  <span className="text-xs text-amber-400 font-mono font-bold">
                    {customDeck.length} / {totalSeats} {isEn ? 'Cards' : 'کارت'}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2 p-3 rounded-2xl bg-black/40 border border-white/5 min-h-[54px]">
                  {customDeck.map((item, idx) => {
                    const def = ROLE_DEFINITIONS[item.roleId] || ROLE_DEFINITIONS.CITIZEN_SIMPLE;
                    const isMafia = def.affiliation === 'MAFIA';
                    const isIndep = def.affiliation === 'INDEPENDENT';

                    return (
                      <div
                        key={item.id}
                        className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 shadow-sm ${
                          isMafia
                            ? 'bg-rose-950/40 border-rose-500/40 text-rose-300'
                            : isIndep
                            ? 'bg-purple-950/40 border-purple-500/40 text-purple-300'
                            : 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
                        }`}
                      >
                        <span>{getLocalizedRoleName(item.roleId, language)}</span>
                        <button
                          onClick={() => handleRemoveRoleFromDeck(idx)}
                          className="hover:text-red-400 p-0.5 rounded ms-1 cursor-pointer"
                          title={isEn ? "Remove card" : "حذف کارت"}
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {['GODFATHER', 'DOCTOR_LECTER', 'MATADOR', 'NATASHA', 'DOCTOR', 'DETECTIVE', 'SNIPER', 'ARMORED', 'BARTENDER', 'PSYCHOLOGIST', 'GUNNER', 'ZODIAC', 'CITIZEN_SIMPLE'].map(r => {
                    const def = ROLE_DEFINITIONS[r];
                    if (!def) return null;
                    return (
                      <button
                        key={r}
                        onClick={() => handleAddRoleToDeck(r)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#1b2130] hover:bg-white/10 text-slate-200 text-[11px] font-bold border border-white/8 flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3 h-3 text-[#e5a93c]" />
                        <span>{getLocalizedRoleName(r, language)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Night 1 Wake-up Rules */}
              <div className="space-y-2.5 pt-3 border-t border-white/5">
                <h3 className="text-sm font-black text-white">
                  {isEn ? 'Night 1 Awake Roles' : 'نقش‌های بیدار در شب معارفه'}
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {[
                    { id: 'BARTENDER', name: isEn ? 'Bartender' : 'ساقی' },
                    { id: 'DETECTIVE', name: isEn ? 'Detective' : 'کارآگاه' },
                    { id: 'PSYCHOLOGIST', name: isEn ? 'Psychologist' : 'روانپزشک' },
                    { id: 'GUNNER', name: isEn ? 'Gunner' : 'تفنگدار' },
                    { id: 'NATASHA', name: isEn ? 'Natasha' : 'ناتاشا' },
                    { id: 'ZODIAC', name: isEn ? 'Zodiac' : 'زودیاک' }
                  ].map(item => {
                    const isChecked = firstNightAwakeRoles.includes(item.id as RoleId);
                    return (
                      <button
                        key={item.id}
                        onClick={() => toggleFirstNightRole(item.id as RoleId)}
                        className={`p-2.5 rounded-xl border text-right transition-all cursor-pointer flex items-center justify-between ${
                          isChecked
                            ? 'bg-amber-500/15 border-amber-400 text-white'
                            : 'bg-[#14141c] border-white/5 text-zinc-400 hover:border-white/20'
                        }`}
                      >
                        <span className="text-xs font-bold">{item.name}</span>
                        <span className={`w-4 h-4 rounded border flex items-center justify-center text-[10px] ${
                          isChecked ? 'bg-amber-500 border-amber-400 text-black font-extrabold' : 'border-zinc-600'
                        }`}>
                          {isChecked && '✓'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Instant Balance Check */}
              <div className="space-y-2.5 pt-3 border-t border-white/5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-black text-white flex items-center gap-1.5">
                    <Bot className="w-4 h-4 text-amber-400" />
                    <span>{isEn ? 'Deck Balance Check' : 'بررسی هوشمند تعادل دک'}</span>
                  </h3>
                  <button
                    onClick={handleAskAiBalance}
                    disabled={isAiLoading}
                    className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {isAiLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                    <span>{isEn ? 'Check Balance' : 'بررسی تعادل'}</span>
                  </button>
                </div>

                {aiAnswer && (
                  <div className="p-3.5 rounded-2xl bg-black/60 border border-amber-500/20 text-xs text-slate-200 whitespace-pre-line leading-relaxed">
                    {aiAnswer}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};
