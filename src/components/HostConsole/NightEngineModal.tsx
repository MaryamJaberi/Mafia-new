import React, { useState, useEffect } from 'react';
import { 
  Moon, X, Check, Shield, Target, Crosshair, 
  Search, VolumeX, AlertTriangle, Sparkles, CheckCircle2,
  Volume2, Wine, Zap, FileText, CheckSquare, Square
} from 'lucide-react';
import { NightActionRecord, Player, RoleId, RoomState, Language } from '../../types/mafia';
import { ROLE_DEFINITIONS } from '../../utils/scenarios';
import { translations, isRtlLanguage } from '../../utils/translations';
import { getLocalizedRoleName } from '../../utils/scenarioLocalization';
import { soundEngine } from '../../utils/audioSynth';

interface NightEngineModalProps {
  isOpen: boolean;
  onClose: () => void;
  room: RoomState;
  onResolveNight: (deadPlayerIds: string[], mutedPlayerId?: string, narrative?: string, brokenShieldPlayerIds?: string[]) => void;
  onHostAction?: (actionType: string, payload?: any) => void;
  onBroadcastNightAudio?: () => void;
  language: Language;
}

export const NightEngineModal: React.FC<NightEngineModalProps> = ({
  isOpen,
  onClose,
  room,
  onResolveNight,
  onHostAction,
  onBroadcastNightAudio,
  language
}) => {
  const isEn = language === 'en';
  const isRtl = isRtlLanguage(language);
  const t = translations[language] || translations.fa;

  // Living & Dead players
  const livingPlayers = room.players.filter(p => p.isAlive);
  const deadPlayers = room.players.filter(p => !p.isAlive);
  const mafiaPlayers = livingPlayers.filter(p => (p.customRoleAffiliation || ROLE_DEFINITIONS[p.role]?.affiliation) === 'MAFIA');
  const deadMafiaCount = deadPlayers.filter(p => (p.customRoleAffiliation || ROLE_DEFINITIONS[p.role]?.affiliation) === 'MAFIA').length;
  const deadCitizenCount = deadPlayers.filter(p => (p.customRoleAffiliation || ROLE_DEFINITIONS[p.role]?.affiliation) === 'CITIZEN').length;

  const doctor = livingPlayers.find(p => p.role === 'DOCTOR' || p.role === 'DOCTOR_WATSON');
  const detective = livingPlayers.find(p => p.role === 'DETECTIVE');
  const sniper = livingPlayers.find(p => p.role === 'SNIPER');
  const doctorLecter = livingPlayers.find(p => p.role === 'DOCTOR_LECTER');
  const natasha = livingPlayers.find(p => p.role === 'NATASHA');
  const bartender = livingPlayers.find(p => p.role === 'BARTENDER' || (p.role as string) === 'SAGHI');
  const gunner = livingPlayers.find(p => p.role === 'GUNNER' || (p.role as string) === 'TOOFANGDAR');
  // Extended scenario roles (from 10-agent playtest & logic audit)
  const matador = livingPlayers.find(p => p.role === 'MATADOR');
  const zodiac = livingPlayers.find(p => p.role === 'ZODIAC');
  const natoOrGodfather = livingPlayers.find(p => p.role === 'NATO' || p.role === 'GODFATHER');
  const saulOrNegotiator = livingPlayers.find(p => p.role === 'SAUL_GOODMAN' || p.role === 'NEGOTIATOR');
  const nostradamus = livingPlayers.find(p => p.role === 'NOSTRADAMUS');
  const constantine = livingPlayers.find(p => p.role === 'CONSTANTINE');
  const dieHard = livingPlayers.find(p => p.role === 'DIE_HARD');

  // Fix: Only INTRO_NIGHT phase is Intro Night (never misclassify regular Night 1!)
  const isIntroNight = room.phase === 'INTRO_NIGHT';
  const isEvenNight = room.dayNumber % 2 === 0;
  const firstNightAwake = room.firstNightAwakeRoles || ['BARTENDER', 'DETECTIVE'];

  // Usage counters from RoomState
  const doctorSelfSaveUsed = (room.abilityUsage?.['DOCTOR_SELF_SAVE'] || 0) >= 1;
  const lecterSelfSaveUsed = (room.abilityUsage?.['LECTER_SELF_SAVE'] || 0) >= 1;
  const sniperBulletsUsed = room.abilityUsage?.['SNIPER_BULLETS'] || 0;
  const sniperBulletsLeft = Math.max(0, 2 - sniperBulletsUsed);
  const dieHardInquiriesUsed = room.abilityUsage?.['DIE_HARD_INQUIRY'] || 0;
  const constantineUsed = (room.abilityUsage?.['CONSTANTINE_REVIVE'] || 0) >= 1;
  const saulUsed = (room.abilityUsage?.['SAUL_BUYOUT'] || 0) >= 1;

  // Selected Targets for this night
  const [mafiaKillTarget, setMafiaKillTarget] = useState<string>('');
  const [doctorSaveTarget, setDoctorSaveTarget] = useState<string>('');
  const [doctorLecterSaveTarget, setDoctorLecterSaveTarget] = useState<string>('');
  const [detectiveCheckTarget, setDetectiveCheckTarget] = useState<string>('');
  const [sniperShotTarget, setSniperShotTarget] = useState<string>('');
  const [natashaMuteTarget, setNatashaMuteTarget] = useState<string>('');
  const [bartenderTarget, setBartenderTarget] = useState<string>('');
  const [gunnerTarget, setGunnerTarget] = useState<string>('');
  const [matadorBlockTarget, setMatadorBlockTarget] = useState<string>('');
  const [zodiacKillTarget, setZodiacKillTarget] = useState<string>('');
  const [natoTargetId, setNatoTargetId] = useState<string>('');
  const [natoGuessedRole, setNatoGuessedRole] = useState<string>('');
  const [saulRecruitTarget, setSaulRecruitTarget] = useState<string>('');
  const [constantineReviveTarget, setConstantineReviveTarget] = useState<string>('');
  const [nostradamusSidePick, setNostradamusSidePick] = useState<'CITIZEN' | 'MAFIA' | ''>(room.nostradamusSide || '');
  const [dieHardInquiryRequested, setDieHardInquiryRequested] = useState<boolean>(false);
  const [claimsNote, setClaimsNote] = useState<string>('');

  // Step Completion tracking (Tick "Done" per point 10)
  const [completedSteps, setCompletedSteps] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (isOpen) {
      setMafiaKillTarget('');
      setDoctorSaveTarget('');
      setDoctorLecterSaveTarget('');
      setDetectiveCheckTarget('');
      setSniperShotTarget('');
      setNatashaMuteTarget('');
      setBartenderTarget('');
      setGunnerTarget('');
      setMatadorBlockTarget('');
      setZodiacKillTarget('');
      setNatoTargetId('');
      setNatoGuessedRole('');
      setSaulRecruitTarget('');
      setConstantineReviveTarget('');
      setNostradamusSidePick(room.nostradamusSide || '');
      setDieHardInquiryRequested(false);
      setClaimsNote('');
      setCompletedSteps({});
    }
  }, [isOpen, room.nostradamusSide]);

  if (!isOpen) return null;

  const isPlayerBlocked = (player?: Player) => {
    if (!player) return false;
    return player.id === bartenderTarget || player.id === matadorBlockTarget;
  };

  const toggleStepDone = (key: string) => {
    soundEngine.playTick();
    setCompletedSteps(prev => ({ ...prev, [key]: !prev[key] }));
  };

  // Detective Result computation
  const getDetectiveResult = (targetId: string) => {
    if (!targetId) return null;
    if (isPlayerBlocked(detective)) {
      return { isPositive: false, message: `🚫 ${t.drunkBlockedBadge || 'مست / بلاک‌شده'}` };
    }
    const target = room.players.find(p => p.id === targetId);
    if (!target) return null;
    const roleDef = ROLE_DEFINITIONS[target.role];
    if (roleDef?.hasInquiryImmunity) {
      return { isPositive: false, message: isEn ? 'Negative inquiry (Godfather / Immunity)' : 'استعلام منفی (پدرخوانده / مصونیت)' };
    }
    if ((target.customRoleAffiliation || roleDef?.affiliation) === 'MAFIA') {
      return { isPositive: true, message: isEn ? 'Positive inquiry (Mafia Member 🔴)' : 'استعلام مثبت (عضو مافیا 🔴)' };
    }
    return { isPositive: false, message: isEn ? 'Negative inquiry (Citizen 🟢)' : 'استعلام منفی (شهروند 🟢)' };
  };

  const detectiveResult = getDetectiveResult(detectiveCheckTarget);

  // Auto Conflict Resolution Preview (Respects Blocks, Shields, House Rules & Never Leaks Secret Notes)
  interface NightResolutionResult {
    deaths: string[];
    logs: string[];
    publicLogs: string[];
    brokenShieldPlayerIds: string[];
  }

  const resolveConflicts = (): NightResolutionResult => {
    const deaths: string[] = [];
    const logs: string[] = [];
    const publicLogs: string[] = [];
    const brokenShieldPlayerIds: string[] = [];
    const doctorBlocked = isPlayerBlocked(doctor);
    const effectiveDoctorSave =
      doctorBlocked || (doctor && doctorSaveTarget === doctor.id && doctorSelfSaveUsed)
        ? ''
        : doctorSaveTarget;
    const lecterBlocked = isPlayerBlocked(doctorLecter);
    const effectiveLecterSave =
      lecterBlocked || (doctorLecter && doctorLecterSaveTarget === doctorLecter.id && lecterSelfSaveUsed)
        ? ''
        : doctorLecterSaveTarget;

    // 0. Pre-pass: Bartender / Matador blocks
    if (bartenderTarget) {
      const bTarget = room.players.find(p => p.id === bartenderTarget);
      logs.push(isEn ? `Bartender negated ${bTarget?.name}'s night action.` : `ساقی اکشن شبانه ${bTarget?.name} را خنثی کرد.`);
    }
    if (matadorBlockTarget) {
      const mTarget = room.players.find(p => p.id === matadorBlockTarget);
      logs.push(isEn ? `Matador blocked ${mTarget?.name}'s ability tonight.` : `ماتادور توانایی ${mTarget?.name} را امشب بلاک کرد.`);
    }

    // Gunner delivery
    if (gunnerTarget && !isPlayerBlocked(gunner)) {
      const gTarget = room.players.find(p => p.id === gunnerTarget);
      logs.push(isEn ? `Gunner delivered weapon to ${gTarget?.name}.` : `تفنگدار اسلحه را به ${gTarget?.name} تحویل داد.`);
    }

    const hasActiveNightShield = (target?: Player) => {
      if (!target) return false;
      const def = ROLE_DEFINITIONS[target.role];
      return Boolean((def?.hasNightShield || target.role === 'ARMORED') && target.hasShield !== false);
    };

    // Mutual exclusion: Negotiator buyout or NATO/Sixth Sense replaces regular Mafia Shot
    const mafiaShotReplacedBySpecial = Boolean(saulRecruitTarget || (natoTargetId && natoGuessedRole));
    const mafiaShooterBlockedByBartender =
      Boolean(bartenderTarget) &&
      mafiaPlayers.some(m => m.id === bartenderTarget && (m.role === 'GODFATHER' || mafiaPlayers.length === 1));

    // 1A. NATO / Godfather Sixth Sense Role Guess (bypasses Doctor!)
    if (natoTargetId && natoGuessedRole && !isPlayerBlocked(natoOrGodfather)) {
      const target = room.players.find(p => p.id === natoTargetId);
      if (target && target.role === natoGuessedRole) {
        if (!deaths.includes(target.id)) deaths.push(target.id);
        logs.push(isEn
          ? `Exact role guess succeeded! ${target.name} was eliminated bypassing Doctor.`
          : `حدس نقش دقیق بود! ${target.name} بدون اثر نجات دکتر از بازی حذف شد.`);
      } else if (target) {
        logs.push(isEn
          ? `Role guess on ${target.name} missed — no elimination.`
          : `حدس نقش روی ${target.name} اشتباه بود و حذف انجام نشد.`);
      }
    }

    // 1B. Mafia Kill (suppressed if Negotiator/NATO used or Bartender blocked Mafia shooter)
    if (mafiaKillTarget && !mafiaShotReplacedBySpecial) {
      if (mafiaShooterBlockedByBartender) {
        logs.push(isEn ? `Bartender neutralized the Mafia night shot.` : `ساقی شات شبانهٔ مافیا را خنثی کرد.`);
      } else {
        const target = room.players.find(p => p.id === mafiaKillTarget);
        if (effectiveDoctorSave === mafiaKillTarget) {
          logs.push(isEn ? `Doctor saved ${target?.name}'s life from mafia shot.` : `پزشک شهر جان ${target?.name} را در برابر شلیک مافیا نجات داد.`);
        } else if (hasActiveNightShield(target)) {
          brokenShieldPlayerIds.push(target!.id);
          logs.push(isEn ? `Mafia shot hit ${target?.name}'s shield and broke it.` : `شلیک مافیا به سپر/جلیقه ${target?.name} اصابت کرد و سپر او شکست.`);
        } else {
          if (!deaths.includes(mafiaKillTarget)) deaths.push(mafiaKillTarget);
          logs.push(isEn ? `${target?.name} was eliminated by mafia shot.` : `${target?.name} با شلیک مافیا کشته شد.`);
        }
      }
    }

    // 1C. Zodiac Even-Night Kill (Guard backfire kills Zodiac!)
    if (zodiacKillTarget && zodiac && isEvenNight && !isPlayerBlocked(zodiac)) {
      const target = room.players.find(p => p.id === zodiacKillTarget);
      if (target?.role === 'GUARD') {
        if (!deaths.includes(zodiac.id)) deaths.push(zodiac.id);
        logs.push(isEn ? `Zodiac shot Guard (${target.name}) and was eliminated by backfire!` : `زودیاک به محافظ (${target.name}) شلیک کرد و خودش از بازی حذف شد!`);
      } else if (effectiveDoctorSave === zodiacKillTarget) {
        logs.push(isEn ? `Doctor saved ${target?.name} from Zodiac.` : `پزشک جان ${target?.name} را از شلیک زودیاک نجات داد.`);
      } else if (hasActiveNightShield(target)) {
        if (!brokenShieldPlayerIds.includes(target!.id)) brokenShieldPlayerIds.push(target!.id);
        logs.push(isEn ? `Zodiac's shot broke ${target?.name}'s shield.` : `شلیک زودیاک سپر ${target?.name} را شکست.`);
      } else {
        if (!deaths.includes(zodiacKillTarget)) deaths.push(zodiacKillTarget);
        logs.push(isEn ? `${target?.name} was eliminated by Zodiac.` : `${target?.name} توسط زودیاک از بازی حذف شد.`);
      }
    }

    // 2. Sniper Shot (respects 2-bullet cap + houseRules + Godfather shield + Independent rule + Lecter)
    if (sniperShotTarget && sniper && sniperBulletsLeft > 0 && !isPlayerBlocked(sniper)) {
      const target = room.players.find(p => p.id === sniperShotTarget);
      const targetAff = target?.customRoleAffiliation || ROLE_DEFINITIONS[target?.role || 'CITIZEN_SIMPLE']?.affiliation || 'CITIZEN';

      if (targetAff === 'MAFIA') {
        if (effectiveLecterSave === sniperShotTarget) {
          logs.push(isEn ? `Doctor Lecter saved mafia (${target?.name}) from sniper shot.` : `دکتر لکتر مافیا (${target?.name}) را از تیر تک‌تیرانداز نجات داد.`);
        } else if (target?.role === 'GODFATHER' && hasActiveNightShield(target)) {
          if (room.houseRules?.sniperOnLeader === 'FIREBACK') {
            if (!deaths.includes(sniper.id)) deaths.push(sniper.id);
            logs.push(isEn ? `Sniper shot Godfather (${target.name}) and suffered fireback!` : `تیر تک‌تیرانداز به پدرخوانده (${target.name}) برخورد کرد و طبق قوانین میز، تک‌تیرانداز حذف شد.`);
          } else {
            if (!brokenShieldPlayerIds.includes(target.id)) brokenShieldPlayerIds.push(target.id);
            logs.push(isEn ? `Sniper shot broke Godfather's (${target.name}) shield.` : `تیر تک‌تیرانداز سپر پدرخوانده (${target.name}) را شکست.`);
          }
        } else {
          if (!deaths.includes(sniperShotTarget)) deaths.push(sniperShotTarget);
          logs.push(isEn ? `Sniper successfully eliminated mafia (${target?.name}).` : `تک‌تیرانداز با موفقیت مافیا (${target?.name}) را حذف کرد.`);
        }
      } else if (targetAff === 'INDEPENDENT') {
        if (room.houseRules?.shotOnIndependent === 'BULLET_WASTED_NO_FIREBACK') {
          logs.push(isEn ? `Sniper shot had no effect on Independent (${target?.name}) — bullet wasted.` : `تیر تک‌تیرانداز روی نقش مستقل (${target?.name}) بی‌اثر بود (فشنگ سوخت).`);
        } else {
          if (!deaths.includes(sniper.id)) deaths.push(sniper.id);
          logs.push(isEn ? `Sniper shot Independent (${target?.name}) and backfired.` : `تیر تک‌تیرانداز به نقش مستقل (${target?.name}) خورد و خودش حذف شد.`);
        }
      } else {
        // Sniper shot a citizen -> Sniper dies (unless Doctor saved the citizen? Standard: Sniper still dies)
        if (!deaths.includes(sniper.id)) deaths.push(sniper.id);
        logs.push(isEn ? `Sniper mistakenly shot a citizen and is eliminated from the game.` : `تک‌تیرانداز اشتباهاً به شهروند شلیک کرد و خودش از بازی خارج شد.`);
      }
    }

    // 3. Natasha Mute
    if (natashaMuteTarget && !isPlayerBlocked(natasha)) {
      const target = room.players.find(p => p.id === natashaMuteTarget);
      logs.push(isEn ? `Natasha silenced ${target?.name} for tomorrow.` : `ناتاشا ${target?.name} را برای روز بعد سایلنت و لال کرد.`);
    }

    // 4. Constantine Revive
    if (constantineReviveTarget && constantine && !isPlayerBlocked(constantine)) {
      const revived = room.players.find(p => p.id === constantineReviveTarget);
      logs.push(isEn ? `Constantine revived ${revived?.name} back into the city!` : `کنستانتین ${revived?.name} را به بازی برگرداند!`);
    }

    // 5. Die-Hard Graveyard Inquiry
    if (dieHardInquiryRequested && dieHard && !isPlayerBlocked(dieHard)) {
      logs.push(isEn
        ? `Graveyard Inquiry: ${deadMafiaCount} Mafia and ${deadCitizenCount} Citizens have been eliminated so far.`
        : `استعلام وضعیت قبرستان: تا این لحظه ${deadMafiaCount} مافیا و ${deadCitizenCount} شهروند از بازی خارج شده‌اند.`);
    }

    // Build strictly PUBLIC sunrise summary (NEVER leaks Doctor save, Matador/Bartender block, Gunner, or Die-Hard secrets!)
    if (deaths.length > 0) {
      const deadNames = deaths.map(id => room.players.find(p => p.id === id)?.name || '').filter(Boolean).join('، ');
      publicLogs.push(
        isEn
          ? `Morning Dawn: ${deadNames} exited the game last night.`
          : `طلوع صبح: دیشب ${deadNames} از بازی خارج شد.`
      );
    } else {
      publicLogs.push(
        isEn
          ? 'Morning Dawn: A peaceful night passed with no eliminations.'
          : 'طلوع صبح: شب آرام گذشت و کسی از بازی خارج نشد.'
      );
    }
    if (natashaMuteTarget && !isPlayerBlocked(natasha)) {
      const target = room.players.find(p => p.id === natashaMuteTarget);
      if (target) {
        publicLogs.push(isEn ? `${target.name} is silenced for today.` : `${target.name} امروز سایلنت است.`);
      }
    }
    if (constantineReviveTarget && constantine && !isPlayerBlocked(constantine)) {
      const revived = room.players.find(p => p.id === constantineReviveTarget);
      if (revived) {
        publicLogs.push(isEn ? `${revived.name} returned to the city!` : `${revived.name} به شهر بازگشت!`);
      }
    }

    // NOTE: claimsNote & god-only logs are NEVER pushed to public narrative (Host Secret Privacy Fix!)
    return { deaths, logs, publicLogs, brokenShieldPlayerIds };
  };

  const { deaths: predictedDeaths, logs: predictedLogs, publicLogs: predictedPublicLogs, brokenShieldPlayerIds: predictedBrokenShields } = resolveConflicts();

  const handleApplyResolution = () => {
    soundEngine.playGong();
    const narrative = predictedPublicLogs.join(' ');
    const usageDelta: Record<string, number> = {};
    if (doctor && doctorSaveTarget === doctor.id && !isPlayerBlocked(doctor)) usageDelta['DOCTOR_SELF_SAVE'] = (room.abilityUsage?.['DOCTOR_SELF_SAVE'] || 0) + 1;
    if (doctorLecter && doctorLecterSaveTarget === doctorLecter.id && !isPlayerBlocked(doctorLecter)) usageDelta['LECTER_SELF_SAVE'] = (room.abilityUsage?.['LECTER_SELF_SAVE'] || 0) + 1;
    if (sniper && sniperShotTarget && sniperBulletsLeft > 0 && !isPlayerBlocked(sniper)) usageDelta['SNIPER_BULLETS'] = sniperBulletsUsed + 1;
    if (dieHard && dieHardInquiryRequested && !isPlayerBlocked(dieHard)) usageDelta['DIE_HARD_INQUIRY'] = dieHardInquiriesUsed + 1;
    if (constantine && constantineReviveTarget && !isPlayerBlocked(constantine)) usageDelta['CONSTANTINE_REVIVE'] = 1;
    if (saulOrNegotiator && saulRecruitTarget && !isPlayerBlocked(saulOrNegotiator)) usageDelta['SAUL_BUYOUT'] = 1;

    const metaPayload: Record<string, any> = {
      lastBlockedTargetId: matadorBlockTarget || null,
    };
    if (Object.keys(usageDelta).length > 0) metaPayload.abilityUsage = usageDelta;
    if (nostradamusSidePick) metaPayload.nostradamusSide = nostradamusSidePick;
    if (constantineReviveTarget && constantine && !isPlayerBlocked(constantine)) metaPayload.revivePlayerId = constantineReviveTarget;
    if (saulRecruitTarget && saulOrNegotiator && !isPlayerBlocked(saulOrNegotiator)) {
      metaPayload.convertPlayerId = saulRecruitTarget;
      metaPayload.newRole = 'MAFIA_SIMPLE';
    }
    if (claimsNote.trim()) {
      metaPayload.hostSecretNotes = { [`night_${room.dayNumber}`]: claimsNote.trim() };
    }
    onHostAction?.('UPDATE_GOD_META', metaPayload);

    onResolveNight(predictedDeaths, (!isPlayerBlocked(natasha) ? natashaMuteTarget : '') || undefined, narrative, predictedBrokenShields);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/90 backdrop-blur-md animate-in fade-in duration-200" dir={isRtl ? 'rtl' : 'ltr'}>
      <div className="bg-[#131722] border border-white/12 rounded-3xl w-full max-w-2xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        
        {/* Header */}
        <div className="p-5 bg-[#171722] border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400">
              <Moon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-white">
                {isIntroNight
                  ? (isEn ? 'Intro Night Checklist (Initial Registrations)' : 'چک‌لیست شب معارفه (ثبت‌های آغازین)')
                  : (isEn ? `Night ${room.dayNumber} Engine — Action Log` : `موتور شب ${room.dayNumber} — ثبت اکشن‌ها`)}
              </h2>
              <p className="text-xs text-zinc-400">
                {isEn
                  ? 'Host console is the source of truth. Check off each role as you wake them.'
                  : 'منبع حقیقت فقط صفحه خداست. هر کس را بیدار کردید تیک انجام شد بزنید.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onBroadcastNightAudio && (
              <button
                onClick={() => {
                  soundEngine.playTick();
                  onBroadcastNightAudio();
                }}
                className="px-3 py-1.5 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 border border-indigo-500/40 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                title={isEn ? 'Broadcast night background music to phones' : 'پخش آهنگ شب روی گوشی‌ها'}
              >
                <Volume2 className="w-4 h-4 text-indigo-400" />
                <span className="hidden sm:inline">{isEn ? 'Play Night Music' : 'پخش آهنگ شب'}</span>
              </button>
            )}
            <button 
              onClick={onClose}
              className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Action Items */}
        <div className={`flex-1 overflow-y-auto p-5 space-y-4 ${isEn ? 'text-left' : 'text-right'}`}>
          
          {/* Intro Night Info */}
          {isIntroNight && (
            <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 leading-relaxed">
              <strong>{isEn ? 'Intro Night:' : 'شب معارفه:'}</strong> {isEn ? 'Mafia shots and doctor saves activate from Night 2 onwards. Only awake intro roles (like Bartender, Researcher, or Mafia eye contact) are recorded.' : 'شلیک مافیا و نجات‌ها معمولاً از شب دوم فعال می‌شوند. تنها نقش‌های بیدار در شب معارفه (مانند ساقی، محقق یا معارفه چشم‌در‌چشم مافیا) ثبت می‌شوند.'}
            </div>
          )}

          {/* 1. Mafia Action */}
          {(!isIntroNight || firstNightAwake.includes('GODFATHER') || firstNightAwake.includes('MAFIA_SIMPLE')) && (
            <div className={`p-4 rounded-2xl border transition-all ${
              completedSteps['MAFIA'] ? 'bg-rose-950/20 border-rose-500/40' : 'bg-black/40 border-zinc-800'
            }`}>
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-xs sm:text-sm text-rose-400 flex items-center gap-1.5">
                  <Target className="w-4 h-4" />
                  <span>{isEn ? 'Mafia Team Elimination Shot:' : 'شلیک مافیا (تیم مافیا):'}</span>
                </span>
                <button 
                  onClick={() => toggleStepDone('MAFIA')}
                  className="flex items-center gap-1.5 text-xs text-zinc-300 hover:text-white cursor-pointer"
                >
                  {completedSteps['MAFIA'] ? <CheckSquare className="w-4 h-4 text-emerald-400" /> : <Square className="w-4 h-4 text-zinc-500" />}
                  <span className={completedSteps['MAFIA'] ? 'text-emerald-400 font-bold' : ''}>
                    {completedSteps['MAFIA'] ? (isEn ? 'Completed' : 'انجام شد') : (isEn ? 'Mark Done' : 'انجام شد')}
                  </span>
                </button>
              </div>
              <select
                value={mafiaKillTarget}
                disabled={Boolean(saulRecruitTarget || (natoTargetId && natoGuessedRole))}
                onChange={(e) => setMafiaKillTarget(e.target.value)}
                className="w-full text-xs font-bold rounded-xl px-3 py-2 bg-zinc-900 border border-zinc-700 text-zinc-100 focus:outline-none focus:border-rose-500 disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <option value="">
                  {saulRecruitTarget || (natoTargetId && natoGuessedRole)
                    ? (isEn ? '-- Replaced by Negotiation / Role Guess tonight --' : '-- امشب جایگزین مذاکره / حدس نقش شد --')
                    : (isEn ? '-- No shot fired / Empty shot --' : '-- شلیکی انجام نشد / شلیک بی‌هدف --')}
                </option>
                {livingPlayers.map(p => (
                  <option key={p.id} value={p.id}>{p.name} (#{p.seatNumber || '-'})</option>
                ))}
              </select>
            </div>
          )}

          {/* 2. Doctor Action */}
          {doctor && !isIntroNight && (
            <div className={`p-4 rounded-2xl border transition-all ${
              completedSteps['DOCTOR'] ? 'bg-emerald-950/20 border-emerald-500/40' : 'bg-black/40 border-zinc-800'
            }`}>
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-xs sm:text-sm text-emerald-400 flex items-center gap-1.5">
                  <Shield className="w-4 h-4" />
                  <span>{isEn ? `Doctor Save (${doctor.name}):` : `نجات دکتر شهر (${doctor.name}):`}</span>
                </span>
                <button 
                  onClick={() => toggleStepDone('DOCTOR')}
                  className="flex items-center gap-1.5 text-xs text-zinc-300 hover:text-white cursor-pointer"
                >
                  {completedSteps['DOCTOR'] ? <CheckSquare className="w-4 h-4 text-emerald-400" /> : <Square className="w-4 h-4 text-zinc-500" />}
                  <span className={completedSteps['DOCTOR'] ? 'text-emerald-400 font-bold' : ''}>
                    {completedSteps['DOCTOR'] ? (isEn ? 'Completed' : 'انجام شد') : (isEn ? 'Mark Done' : 'انجام شد')}
                  </span>
                </button>
              </div>
              <select
                value={doctorSaveTarget}
                onChange={(e) => setDoctorSaveTarget(e.target.value)}
                className="w-full text-xs font-bold rounded-xl px-3 py-2 bg-zinc-900 border border-zinc-700 text-zinc-100 focus:outline-none focus:border-emerald-500"
              >
                <option value="">{isEn ? '-- No save performed --' : '-- نجاتی انجام نداد --'}</option>
                {livingPlayers.map(p => {
                  const isSelfDisabled = p.id === doctor.id && doctorSelfSaveUsed;
                  return (
                    <option key={p.id} value={p.id} disabled={isSelfDisabled}>
                      {p.name} (#{p.seatNumber || '-'}) {p.id === doctor.id ? (isSelfDisabled ? (isEn ? '(Self-heal USED)' : '(خوددرمانی مصرف شده)') : (isEn ? '(Self-heal)' : '(خوددرمانی)')) : ''}
                    </option>
                  );
                })}
              </select>
            </div>
          )}

          {/* 3. Detective / Researcher */}
          {detective && (!isIntroNight || firstNightAwake.includes('DETECTIVE')) && (
            <div className={`p-4 rounded-2xl border transition-all ${
              completedSteps['DETECTIVE'] ? 'bg-sky-950/20 border-sky-500/40' : 'bg-black/40 border-zinc-800'
            }`}>
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-xs sm:text-sm text-sky-400 flex items-center gap-1.5">
                  <Search className="w-4 h-4" />
                  <span>{isEn ? `Detective / Researcher Inquiry (${detective.name}):` : `استعلام کارآگاه / محقق (${detective.name}):`}</span>
                </span>
                <button 
                  onClick={() => toggleStepDone('DETECTIVE')}
                  className="flex items-center gap-1.5 text-xs text-zinc-300 hover:text-white cursor-pointer"
                >
                  {completedSteps['DETECTIVE'] ? <CheckSquare className="w-4 h-4 text-emerald-400" /> : <Square className="w-4 h-4 text-zinc-500" />}
                  <span className={completedSteps['DETECTIVE'] ? 'text-emerald-400 font-bold' : ''}>
                    {completedSteps['DETECTIVE'] ? (isEn ? 'Completed' : 'انجام شد') : (isEn ? 'Mark Done' : 'انجام شد')}
                  </span>
                </button>
              </div>
              {detectiveResult && (
                <div className={`mb-2 text-xs font-bold px-3 py-1.5 rounded-xl border ${
                  detectiveResult.isPositive
                    ? 'bg-rose-500/20 text-rose-300 border-rose-500/40 animate-pulse'
                    : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                }`}>
                  {detectiveResult.message}
                </div>
              )}
              <select
                value={detectiveCheckTarget}
                onChange={(e) => setDetectiveCheckTarget(e.target.value)}
                className="w-full text-xs font-bold rounded-xl px-3 py-2 bg-zinc-900 border border-zinc-700 text-zinc-100 focus:outline-none focus:border-sky-500"
              >
                <option value="">{isEn ? '-- No inquiry taken --' : '-- استعلامی نگرفت --'}</option>
                {livingPlayers.filter(p => p.id !== detective.id).map(p => (
                  <option key={p.id} value={p.id}>{p.name} (#{p.seatNumber || '-'})</option>
                ))}
              </select>
            </div>
          )}

          {/* 4. Bartender / Saghi */}
          {bartender && (
            <div className={`p-4 rounded-2xl border transition-all ${
              completedSteps['BARTENDER'] ? 'bg-amber-950/20 border-amber-500/40' : 'bg-black/40 border-zinc-800'
            }`}>
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-xs sm:text-sm text-amber-400 flex items-center gap-1.5">
                  <Wine className="w-4 h-4" />
                  <span>{isEn ? `Bartender Choice (${bartender.name}):` : `انتخاب ساقی / بارتندر (${bartender.name}):`}</span>
                </span>
                <button 
                  onClick={() => toggleStepDone('BARTENDER')}
                  className="flex items-center gap-1.5 text-xs text-zinc-300 hover:text-white cursor-pointer"
                >
                  {completedSteps['BARTENDER'] ? <CheckSquare className="w-4 h-4 text-emerald-400" /> : <Square className="w-4 h-4 text-zinc-500" />}
                  <span className={completedSteps['BARTENDER'] ? 'text-emerald-400 font-bold' : ''}>
                    {completedSteps['BARTENDER'] ? (isEn ? 'Completed' : 'انجام شد') : (isEn ? 'Mark Done' : 'انجام شد')}
                  </span>
                </button>
              </div>
              <select
                value={bartenderTarget}
                onChange={(e) => setBartenderTarget(e.target.value)}
                className="w-full text-xs font-bold rounded-xl px-3 py-2 bg-zinc-900 border border-zinc-700 text-zinc-100 focus:outline-none focus:border-amber-500"
              >
                <option value="">{isEn ? '-- No target chosen --' : '-- کسی را انتخاب نکرد --'}</option>
                {livingPlayers.filter(p => p.id !== bartender.id).map(p => (
                  <option key={p.id} value={p.id}>{p.name} (#{p.seatNumber || '-'})</option>
                ))}
              </select>
            </div>
          )}

          {/* 5. Gunner / تفنگدار */}
          {gunner && (
            <div className={`p-4 rounded-2xl border transition-all ${
              completedSteps['GUNNER'] ? 'bg-orange-950/20 border-orange-500/40' : 'bg-black/40 border-zinc-800'
            }`}>
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-xs sm:text-sm text-orange-400 flex items-center gap-1.5">
                  <Zap className="w-4 h-4" />
                  <span>{isEn ? `Gunner Weapon Delivery (${gunner.name}):` : `تحویل اسلحه توسط تفنگدار (${gunner.name}):`}</span>
                </span>
                <button 
                  onClick={() => toggleStepDone('GUNNER')}
                  className="flex items-center gap-1.5 text-xs text-zinc-300 hover:text-white cursor-pointer"
                >
                  {completedSteps['GUNNER'] ? <CheckSquare className="w-4 h-4 text-emerald-400" /> : <Square className="w-4 h-4 text-zinc-500" />}
                  <span className={completedSteps['GUNNER'] ? 'text-emerald-400 font-bold' : ''}>
                    {completedSteps['GUNNER'] ? (isEn ? 'Completed' : 'انجام شد') : (isEn ? 'Mark Done' : 'انجام شد')}
                  </span>
                </button>
              </div>
              <select
                value={gunnerTarget}
                onChange={(e) => setGunnerTarget(e.target.value)}
                className="w-full text-xs font-bold rounded-xl px-3 py-2 bg-zinc-900 border border-zinc-700 text-zinc-100 focus:outline-none focus:border-orange-500"
              >
                <option value="">{isEn ? '-- No gun given --' : '-- اسلحه‌ای تحویل نداد --'}</option>
                {livingPlayers.filter(p => p.id !== gunner.id).map(p => (
                  <option key={p.id} value={p.id}>{p.name} (#{p.seatNumber || '-'})</option>
                ))}
              </select>
            </div>
          )}

          {/* 6. Sniper */}
          {sniper && !isIntroNight && (
            <div className={`p-4 rounded-2xl border transition-all ${
              completedSteps['SNIPER'] ? 'bg-amber-950/20 border-amber-500/40' : 'bg-black/40 border-zinc-800'
            }`}>
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-xs sm:text-sm text-amber-400 flex items-center gap-1.5">
                  <Crosshair className="w-4 h-4" />
                  <span>{isEn ? `Sniper Shot (${sniper.name}):` : `شلیک تک‌تیرانداز (${sniper.name}):`}</span>
                </span>
                <button 
                  onClick={() => toggleStepDone('SNIPER')}
                  className="flex items-center gap-1.5 text-xs text-zinc-300 hover:text-white cursor-pointer"
                >
                  {completedSteps['SNIPER'] ? <CheckSquare className="w-4 h-4 text-emerald-400" /> : <Square className="w-4 h-4 text-zinc-500" />}
                  <span className={completedSteps['SNIPER'] ? 'text-emerald-400 font-bold' : ''}>
                    {completedSteps['SNIPER'] ? (isEn ? 'Completed' : 'انجام شد') : (isEn ? 'Mark Done' : 'انجام شد')}
                  </span>
                </button>
              </div>
              <select
                value={sniperShotTarget}
                disabled={sniperBulletsLeft <= 0}
                onChange={(e) => setSniperShotTarget(e.target.value)}
                className="w-full text-xs font-bold rounded-xl px-3 py-2 bg-zinc-900 border border-zinc-700 text-zinc-100 focus:outline-none focus:border-amber-500 disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <option value="">
                  {sniperBulletsLeft <= 0
                    ? (isEn ? '-- Out of bullets (0/2 left) --' : '-- تیر تمام شده (۰ از ۲ باقی‌مانده) --')
                    : (isEn ? `-- No shot fired (${sniperBulletsLeft} bullets left) --` : `-- شلیکی نکرد (${sniperBulletsLeft} تیر باقی‌مانده) --`)}
                </option>
                {livingPlayers.filter(p => p.id !== sniper.id).map(p => (
                  <option key={p.id} value={p.id}>{p.name} (#{p.seatNumber || '-'})</option>
                ))}
              </select>
            </div>
          )}

          {/* 7. Doctor Lecter */}
          {doctorLecter && !isIntroNight && (
            <div className={`p-4 rounded-2xl border transition-all ${
              completedSteps['LECTER'] ? 'bg-pink-950/20 border-pink-500/40' : 'bg-black/40 border-zinc-800'
            }`}>
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-xs sm:text-sm text-pink-400 flex items-center gap-1.5">
                  <Shield className="w-4 h-4" />
                  <span>{isEn ? `Doctor Lecter Save (${doctorLecter.name}):` : `نجات دکتر لکتر مافیا (${doctorLecter.name}):`}</span>
                </span>
                <button 
                  onClick={() => toggleStepDone('LECTER')}
                  className="flex items-center gap-1.5 text-xs text-zinc-300 hover:text-white cursor-pointer"
                >
                  {completedSteps['LECTER'] ? <CheckSquare className="w-4 h-4 text-emerald-400" /> : <Square className="w-4 h-4 text-zinc-500" />}
                  <span className={completedSteps['LECTER'] ? 'text-emerald-400 font-bold' : ''}>
                    {completedSteps['LECTER'] ? (isEn ? 'Completed' : 'انجام شد') : (isEn ? 'Mark Done' : 'انجام شد')}
                  </span>
                </button>
              </div>
              <select
                value={doctorLecterSaveTarget}
                onChange={(e) => setDoctorLecterSaveTarget(e.target.value)}
                className="w-full text-xs font-bold rounded-xl px-3 py-2 bg-zinc-900 border border-zinc-700 text-zinc-100 focus:outline-none"
              >
                <option value="">{isEn ? '-- No save performed --' : '-- نجات نداد --'}</option>
                {mafiaPlayers.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
          )}

          {/* 8. Natasha */}
          {natasha && !isIntroNight && (
            <div className={`p-4 rounded-2xl border transition-all ${
              completedSteps['NATASHA'] ? 'bg-purple-950/20 border-purple-500/40' : 'bg-black/40 border-zinc-800'
            }`}>
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-xs sm:text-sm text-purple-400 flex items-center gap-1.5">
                  <VolumeX className="w-4 h-4" />
                  <span>{isEn ? `Natasha Silence (${natasha.name}):` : `سکوت‌دهی ناتاشا (${natasha.name}):`}</span>
                </span>
                <button 
                  onClick={() => toggleStepDone('NATASHA')}
                  className="flex items-center gap-1.5 text-xs text-zinc-300 hover:text-white cursor-pointer"
                >
                  {completedSteps['NATASHA'] ? <CheckSquare className="w-4 h-4 text-emerald-400" /> : <Square className="w-4 h-4 text-zinc-500" />}
                  <span className={completedSteps['NATASHA'] ? 'text-emerald-400 font-bold' : ''}>
                    {completedSteps['NATASHA'] ? (isEn ? 'Completed' : 'انجام شد') : (isEn ? 'Mark Done' : 'انجام شد')}
                  </span>
                </button>
              </div>
              <select
                value={natashaMuteTarget}
                onChange={(e) => setNatashaMuteTarget(e.target.value)}
                className="w-full text-xs font-bold rounded-xl px-3 py-2 bg-zinc-900 border border-zinc-700 text-zinc-100 focus:outline-none"
              >
                <option value="">{isEn ? '-- No player silenced --' : '-- کسی را ساکت نکرد --'}</option>
                {livingPlayers.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
          )}

          {/* Extended Scenario Roles (Matador, Zodiac, NATO/Sixth Sense, Saul, Nostradamus, Constantine, Die-Hard) */}
          {!isIntroNight && matador && (
            <div className="p-4 rounded-2xl bg-[#1b2130]/70 border border-rose-500/30 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-rose-300">
                <span>🚫 {t.matadorBlockLabel || 'بلاک ماتادور'} ({matador.name})</span>
                {room.lastBlockedTargetId && (
                  <span className="text-[10px] text-[#e5a93c]">
                    ⚠️ {room.players.find(p => p.id === room.lastBlockedTargetId)?.name}
                  </span>
                )}
              </div>
              <select
                value={matadorBlockTarget}
                onChange={(e) => setMatadorBlockTarget(e.target.value)}
                className="ui-input w-full text-xs font-bold px-3 py-2"
              >
                <option value="">-- {t.none || 'هیچکس'} --</option>
                {livingPlayers.filter(p => p.id !== room.lastBlockedTargetId).map(p => (
                  <option key={p.id} value={p.id}>{p.name} (#{p.seatNumber})</option>
                ))}
              </select>
            </div>
          )}

          {!isIntroNight && zodiac && (
            <div className="p-4 rounded-2xl bg-indigo-950/35 border border-indigo-500/35 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-indigo-300">
                <span>♈ {getLocalizedRoleName('ZODIAC', language)} ({zodiac.name})</span>
                <span className={`ui-pill ${isEvenNight ? 'text-[#e5a93c] border-[#e5a93c]/40' : 'text-slate-400'}`}>
                  {isEvenNight ? (t.zodiacEvenNightBadge || 'شب زوج — فعال') : (t.zodiacOddNightBadge || 'شب فرد — خواب')}
                </span>
              </div>
              {isEvenNight && (
                <select
                  value={zodiacKillTarget}
                  onChange={(e) => setZodiacKillTarget(e.target.value)}
                  className="ui-input w-full text-xs font-bold px-3 py-2"
                >
                  <option value="">-- {t.none || 'شلیک نکرد'} --</option>
                  {livingPlayers.filter(p => p.id !== zodiac.id).map(p => (
                    <option key={p.id} value={p.id}>{p.name} (#{p.seatNumber})</option>
                  ))}
                </select>
              )}
            </div>
          )}

          {!isIntroNight && natoOrGodfather && (
            <div className="p-4 rounded-2xl bg-rose-950/25 border border-rose-500/30 space-y-2">
              <span className="font-bold text-xs text-rose-300 block">
                🎯 {t.natoGuessLabel || 'حدس نقش ناتو / حس ششم پدرخوانده'} ({natoOrGodfather.name})
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <select
                  value={natoTargetId}
                  onChange={(e) => setNatoTargetId(e.target.value)}
                  className="ui-input text-xs font-bold px-3 py-2"
                >
                  <option value="">-- {t.selectPlayer || 'انتخاب هدف'} --</option>
                  {livingPlayers.filter(p => (p.customRoleAffiliation || ROLE_DEFINITIONS[p.role]?.affiliation) !== 'MAFIA').map(p => (
                    <option key={p.id} value={p.id}>{p.name} (#{p.seatNumber})</option>
                  ))}
                </select>
                <select
                  value={natoGuessedRole}
                  onChange={(e) => setNatoGuessedRole(e.target.value)}
                  className="ui-input text-xs font-bold px-3 py-2"
                >
                  <option value="">-- {t.roleLabel || 'نقش حدسی'} --</option>
                  {Object.keys(ROLE_DEFINITIONS).filter(id => ROLE_DEFINITIONS[id].affiliation !== 'MAFIA').map(id => (
                    <option key={id} value={id}>{getLocalizedRoleName(id, language)}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {!isIntroNight && saulOrNegotiator && !saulUsed && deadMafiaCount >= 1 && (
            <div className="p-4 rounded-2xl bg-[#e5a93c]/10 border border-[#e5a93c]/35 space-y-2">
              <span className="font-bold text-xs text-[#e5a93c] block">
                💼 {t.saulBuyoutLabel || 'خرید شهروند ساده'} ({saulOrNegotiator.name})
              </span>
              <select
                value={saulRecruitTarget}
                onChange={(e) => {
                  const v = e.target.value;
                  setSaulRecruitTarget(v);
                  if (v) setMafiaKillTarget('');
                }}
                className="ui-input w-full text-xs font-bold px-3 py-2"
              >
                <option value="">-- {t.none || 'خرید / مذاکره انجام نشد'} --</option>
                {livingPlayers
                  .filter(p => p.role === 'CITIZEN_SIMPLE' || (p.role === 'ARMORED' && p.hasShield === false))
                  .map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name} (#{p.seatNumber}){p.role === 'ARMORED' ? (isEn ? ' — Unarmored' : ' — زره‌پوش بی‌زره') : ''}
                    </option>
                  ))}
              </select>
            </div>
          )}

          {nostradamus && (
            <div className="p-4 rounded-2xl bg-indigo-950/30 border border-indigo-500/35 space-y-2">
              <span className="font-bold text-xs text-indigo-300 block">
                🔮 {t.nostradamusSideLabel || 'جناح انتخابی نوستراداموس'} ({nostradamus.name})
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => setNostradamusSidePick('CITIZEN')}
                  className={`flex-1 py-2 min-h-[40px] rounded-xl text-xs font-extrabold border cursor-pointer ${
                    nostradamusSidePick === 'CITIZEN' ? 'bg-teal-500 text-[#0b0d12] border-teal-400' : 'bg-[#1b2130] text-slate-300 border-white/10'
                  }`}
                >
                  🛡️ {t.citizensTeam || 'شهروند'}
                </button>
                <button
                  onClick={() => setNostradamusSidePick('MAFIA')}
                  className={`flex-1 py-2 min-h-[40px] rounded-xl text-xs font-extrabold border cursor-pointer ${
                    nostradamusSidePick === 'MAFIA' ? 'bg-rose-600 text-white border-rose-500' : 'bg-[#1b2130] text-slate-300 border-white/10'
                  }`}
                >
                  🔫 {t.mafiaTeam || 'مافیا'}
                </button>
              </div>
            </div>
          )}

          {!isIntroNight && constantine && !constantineUsed && deadPlayers.length > 0 && (
            <div className="p-4 rounded-2xl bg-teal-950/30 border border-teal-500/35 space-y-2">
              <span className="font-bold text-xs text-teal-300 block">
                ✨ {t.constantineReviveLabel || 'احیای کنستانتین'} ({constantine.name})
              </span>
              <select
                value={constantineReviveTarget}
                onChange={(e) => setConstantineReviveTarget(e.target.value)}
                className="ui-input w-full text-xs font-bold px-3 py-2"
              >
                <option value="">-- {t.none || 'احیا نکرد'} --</option>
                {deadPlayers.map(p => (
                  <option key={p.id} value={p.id}>{p.name} (#{p.seatNumber})</option>
                ))}
              </select>
            </div>
          )}

          {!isIntroNight && dieHard && (
            <div className="p-4 rounded-2xl bg-[#1b2130]/70 border border-teal-500/30 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-teal-200">
                🛡️ {getLocalizedRoleName('DIE_HARD', language)} ({dieHard.name}) — {t.graveyardInquiryBtn || 'استعلام وضعیت'}:{' '}
                <bdi dir="ltr" className="font-tabular">{2 - dieHardInquiriesUsed}/2</bdi>
              </div>
              <button
                disabled={dieHardInquiriesUsed >= 2}
                onClick={() => setDieHardInquiryRequested(!dieHardInquiryRequested)}
                className={`px-3 py-2 min-h-[40px] rounded-xl text-xs font-extrabold border cursor-pointer ${
                  dieHardInquiryRequested
                    ? 'bg-teal-500 text-[#0b0d12] border-teal-400'
                    : 'bg-[#0e121b] text-teal-300 border-teal-500/35 disabled:opacity-40'
                }`}
              >
                {dieHardInquiryRequested ? `✓ (${deadMafiaCount}M / ${deadCitizenCount}C)` : (t.graveyardInquiryBtn || 'ثبت استعلام')}
              </button>
            </div>
          )}

          {/* Ability Status HUD (Doctor Self-Save, Lecter Self-Save, Sniper Ammo) */}
          <div className="flex flex-wrap gap-2">
            {doctor && (
              <span className={`ui-pill ${doctorSelfSaveUsed ? 'text-rose-300 border-rose-500/35' : 'text-teal-300 border-teal-500/35'}`}>
                🩺 {getLocalizedRoleName(doctor.role, language)}: {doctorSelfSaveUsed ? (t.selfSaveUsed || 'خودنجات مصرف شد') : '1/1'}
              </span>
            )}
            {doctorLecter && (
              <span className={`ui-pill ${lecterSelfSaveUsed ? 'text-rose-300 border-rose-500/35' : 'text-[#e5a93c] border-[#e5a93c]/35'}`}>
                💉 {getLocalizedRoleName('DOCTOR_LECTER', language)}: {lecterSelfSaveUsed ? (t.selfSaveUsed || 'خودنجات مصرف شد') : '1/1'}
              </span>
            )}
            {sniper && (
              <span className="ui-pill text-[#e5a93c] border-[#e5a93c]/35">
                🎯 {t.ammoRemaining || 'فشنگ باقی‌مانده'}: <bdi dir="ltr" className="font-tabular">{sniperBulletsLeft}/2</bdi>
              </span>
            )}
          </div>

          {/* 9. Claims Register (Host Secret Note — strictly private, never leaked to public narrative) */}
          <div className="p-4 rounded-2xl bg-[#0e121b] border border-white/10 space-y-2">
            <span className="font-bold text-xs text-slate-200 flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-[#e5a93c]" />
              <span>{isEn ? 'Host Secret Note (Private):' : 'یادداشت مخفی گاد (خصوصی):'}</span>
            </span>
            <p className="text-[11px] text-slate-400">{t.hostSecretNoteHint || 'فقط در دفترچه مخفی گاد ذخیره می‌شود و هرگز در روایت صبح نمایش داده نمی‌شود.'}</p>
            <input
              type="text"
              value={claimsNote}
              onChange={(e) => setClaimsNote(e.target.value)}
              placeholder={isEn ? 'e.g. Seat 3 claimed Doctor...' : 'مثال: صندلی ۳ ادعای دکتر کرد...'}
              className="ui-input w-full text-xs px-3 py-2"
            />
          </div>

          {/* Conflict Resolution Result Box */}
          <div className="p-4 bg-indigo-950/40 rounded-2xl border border-indigo-500/40 space-y-2">
            <h4 className="font-bold text-xs text-indigo-300 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" />
              <span>{isEn ? 'Auto Conflict Resolution (Morning Preview):' : 'نتیجه محاسبه خودکار تعارضات شب (پیش‌نمایش وقایع صبح):'}</span>
            </h4>
            <div className="text-xs text-zinc-200 space-y-1">
              {predictedLogs.length > 0 ? (
                predictedLogs.map((log, idx) => (
                  <div key={idx} className="flex items-center gap-1.5">
                    <span className="text-indigo-400">•</span>
                    <span>{log}</span>
                  </div>
                ))
              ) : (
                <span className="text-zinc-500">{isEn ? 'No elimination action registered (Quiet night).' : 'اکشنی برای خروج ثبت نشده است (شب آرام).'}</span>
              )}
            </div>
          </div>

        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-zinc-800 bg-[#14141c] flex items-center justify-between gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold text-xs cursor-pointer"
          >
            {isEn ? 'Cancel' : 'انصراف'}
          </button>

          <button
            onClick={handleApplyResolution}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-extrabold text-xs sm:text-sm shadow-lg shadow-rose-950 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{isEn ? 'Apply Results & Sunrise ☀️' : 'اعمال نتایج و طلوع آفتاب ☀️'}</span>
          </button>
        </div>

      </div>
    </div>
  );
};
