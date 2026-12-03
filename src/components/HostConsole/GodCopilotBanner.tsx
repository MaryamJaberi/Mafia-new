import React from 'react';
import {
  Sparkles,
  Users,
  Shuffle,
  Sun,
  Moon,
  Vote,
  Trophy,
  MessageCircle,
  ArrowLeft,
  ArrowRight,
  UserPlus,
} from 'lucide-react';
import { GamePhase, Language, RoomState } from '../../types/mafia';
import { isRtlLanguage } from '../../utils/translations';
import { soundEngine } from '../../utils/audioSynth';

interface GodCopilotBannerProps {
  room: RoomState;
  language: Language;
  onPrimaryAction: () => void;
  onAddQuickBots?: () => void;
  onOpenNightEngine?: () => void;
  onOpenVoting?: () => void;
}

interface CopilotStepInfo {
  stepIndex: number; // 0..3
  badge: Record<Language, string>;
  title: Record<Language, string>;
  sayAloud: Record<Language, string>;
  ctaLabel: Record<Language, string>;
  icon: 'users' | 'shuffle' | 'sun' | 'vote' | 'moon' | 'trophy';
}

export const GodCopilotBanner: React.FC<GodCopilotBannerProps> = ({
  room,
  language,
  onPrimaryAction,
  onAddQuickBots,
  onOpenNightEngine,
  onOpenVoting,
}) => {
  const isRtl = isRtlLanguage(language);
  const Arrow = isRtl ? ArrowLeft : ArrowRight;

  const totalPlayers = room.players.length;
  const aliveCount = room.players.filter((p) => p.isAlive).length;
  const rolesReady = Boolean(room.rolesDistributed || (totalPlayers > 0 && room.phase !== 'LOBBY' && room.phase !== 'SETUP'));

  const getStepInfo = (): CopilotStepInfo => {
    if (room.phase === 'GAME_OVER' || room.winner) {
      return {
        stepIndex: 3,
        badge: { fa: 'پایان بازی', en: 'Match Complete', ar: 'نهاية اللعبة', tr: 'Oyun Bitti' },
        title: {
          fa: 'بازی تمام شد! نقش همه بازیکنان را افشا کن',
          en: 'Game Over! Reveal everyone’s roles to the table',
          ar: 'انتهت اللعبة! اكشف أدوار جميع اللاعبين الآن',
          tr: 'Oyun Bitti! Tüm oyuncuların rollerini açıklayın',
        },
        sayAloud: {
          fa: '«دست مریزاد! بازی تموم شد؛ الان می‌تونید کارت‌های نقش همدیگه رو ببینید.»',
          en: '"Great game everyone! You may now reveal your secret role cards."',
          ar: '«لعبة رائعة! انتهت الجولة ويمكن للجميع كشف أدوارهم الآن.»',
          tr: '"Harika oyundu! Artık gizli rol kartlarınızı açıklayabilirsiniz."',
        },
        ctaLabel: { fa: 'مشاهده وقایع‌نامه', en: 'View Chronicle', ar: 'عرض السجل', tr: 'Günlüğü Gör' },
        icon: 'trophy',
      };
    }

    if (totalPlayers === 0) {
      return {
        stepIndex: 0,
        badge: { fa: 'قدم ۱ از ۴ • جمع شدن بازیکن‌ها', en: 'Step 1 of 4 • Gather Players', ar: 'الخطوة ١ من ٤ • جمع اللاعبين', tr: 'Adım 1/4 • Oyuncuları Topla' },
        title: {
          fa: 'هنوز بازیکنی روی صندلی ننشسته! کد اتاق رو نشون بده یا بازیکن اضافه کن',
          en: 'No players seated yet — share the QR code or add seats quickly',
          ar: 'لا يوجد لاعبون بعد — شارك رمز QR أو أضف مقاعد بسرعة',
          tr: 'Henüz oyuncu yok — QR kodunu paylaşın veya hızlıca koltuk ekleyin',
        },
        sayAloud: {
          fa: '«بچه‌ها کد اتاق رو بزنید یا QR رو اسکن کنید تا اسمتون روی صندلی بیفته.»',
          en: '"Everyone scan the QR code or enter the room code to take your seat."',
          ar: '«امسحوا رمز QR أو أدخلوا كود الغرفة للانضمام إلى الطاولة.»',
          tr: '"Herkes QR kodunu tarasın veya oda kodunu girerek koltuğuna otursun."',
        },
        ctaLabel: {
          fa: 'چیدن سریع ۱۰ صندلی آماده',
          en: 'Quick-Fill 10 Seats',
          ar: 'تعبئة سريعة لـ ١٠ مقاعد',
          tr: '10 Koltuğu Hızlı Doldur',
        },
        icon: 'users',
      };
    }

    if (room.phase === 'LOBBY' || room.phase === 'SETUP' || room.phase === 'RULES_REVIEW' || room.phase === 'ROLE_DEAL') {
      return {
        stepIndex: 1,
        badge: { fa: 'قدم ۲ از ۴ • پخش نقش‌ها', en: 'Step 2 of 4 • Deal Roles', ar: 'الخطوة ٢ من ٤ • توزيع الأدوار', tr: 'Adım 2/4 • Rolleri Dağıt' },
        title: {
          fa: `${totalPlayers} بازیکن آماده‌اند — نقش‌ها را پخش کن تا هرکس کارتش را ببیند`,
          en: `${totalPlayers} players seated — deal secret roles to start`,
          ar: `${totalPlayers} لاعبين جاهزون — وزّع الأدوار السرية للبدء`,
          tr: `${totalPlayers} oyuncu hazır — başlamak için gizli rolleri dağıtın`,
        },
        sayAloud: {
          fa: '«نقش‌ها پخش شد؛ هرکس فقط کارت خودش رو ببینه و گوشیش رو برگردونه.»',
          en: '"Roles are dealt! Peek at your secret card privately, then place your phone face-down."',
          ar: '«تم توزيع الأدوار؛ تفقّد بطاقتك سراً ثم اقلب هاتفك.»',
          tr: '"Roller dağıtıldı! Kartınıza gizlice bakın ve telefonunuzu kapatın."',
        },
        ctaLabel: {
          fa: rolesReady ? 'شروع روز معارفه' : 'پخش نقش و شروع بازی',
          en: rolesReady ? 'Start Intro Day' : 'Deal Roles & Start',
          ar: rolesReady ? 'بدء يوم التعارف' : 'توزيع الأدوار والبدء',
          tr: rolesReady ? 'Tanışma Gününü Başlat' : 'Rolleri Dağıt ve Başlat',
        },
        icon: 'shuffle',
      };
    }

    if (room.phase === 'INTRO_DAY' || room.phase === 'DAY_DISCUSSION' || room.phase === 'DAY_ACCUSATION') {
      return {
        stepIndex: 2,
        badge: {
          fa: `قدم ۳ از ۴ • روز ${room.dayNumber} (${aliveCount} نفر زنده)`,
          en: `Step 3 of 4 • Day ${room.dayNumber} (${aliveCount} Alive)`,
          ar: `الخطوة ٣ من ٤ • اليوم ${room.dayNumber} (${aliveCount} أحياء)`,
          tr: `Adım 3/4 • Gün ${room.dayNumber} (${aliveCount} Hayatta)`,
        },
        title: {
          fa:
            room.phase === 'INTRO_DAY'
              ? 'روز معارفه: هر بازیکن کوتاه خودش را معرفی می‌کند (بدون حذف)'
              : 'نوبت صحبت روز است — تایمر هر صندلی را بزن و اتهام‌ها را ثبت کن',
          en:
            room.phase === 'INTRO_DAY'
              ? 'Intro Day: quick introductions around the table (no elimination)'
              : 'Day Discussion: tap each speaker timer and log accusations',
          ar:
            room.phase === 'INTRO_DAY'
              ? 'يوم التعارف: تعريف سريع لكل لاعب بدون إقصاء'
              : 'نقاش النهار: شغّل مؤقت المتحدث وسجّل الاتهامات',
          tr:
            room.phase === 'INTRO_DAY'
              ? 'Tanışma Günü: her oyuncu kısaca kendini tanıtır (elenme yok)'
              : 'Gündüz Tartışması: konuşmacı sayacını başlatın ve suçlamaları kaydedin',
        },
        sayAloud: {
          fa:
            room.phase === 'INTRO_DAY'
              ? '«روز معارفه‌ست، هر نفر ۳۰ ثانیه صحبت کنه؛ امشب مافیا همو می‌بینه.»'
              : '«نوبت صحبت به ترتیب صندلی‌هاست؛ لطفاً وسط حرف همدیگه نپرید.»',
          en:
            room.phase === 'INTRO_DAY'
              ? '"Welcome to Intro Day — 30 seconds each, no voting today."'
              : '"Speaking order goes clockwise — please hold challenges until invited."',
          ar:
            room.phase === 'INTRO_DAY'
              ? '«أهلاً بكم في يوم التعارف — ٣٠ ثانية لكل لاعب بدون تصويت.»'
              : '«الحديث بالترتيب حسب المقاعد؛ يرجى عدم المقاطعة.»',
          tr:
            room.phase === 'INTRO_DAY'
              ? '"Tanışma Gününe hoş geldiniz — kişi başı 30 saniye, bugün oylama yok."'
              : '"Konuşma sırası koltuklara göre ilerliyor; lütfen söz kesmeyin."',
        },
        ctaLabel: {
          fa: room.phase === 'INTRO_DAY' ? 'رفتن به شب معارفه' : 'شروع رأی‌گیری و دفاعیه',
          en: room.phase === 'INTRO_DAY' ? 'Proceed to Intro Night' : 'Open Voting & Defense',
          ar: room.phase === 'INTRO_DAY' ? 'الانتقال لليلة التعارف' : 'فتح التصويت والدفاع',
          tr: room.phase === 'INTRO_DAY' ? 'Tanışma Gecesine Geç' : 'Oylama ve Savunmayı Aç',
        },
        icon: room.phase === 'INTRO_DAY' ? 'moon' : 'vote',
      };
    }

    if (room.phase === 'DAY_DEFENSE' || room.phase === 'DAY_VOTING' || room.phase === 'DAY_LAST_WORDS') {
      return {
        stepIndex: 2,
        badge: { fa: `فاز رأی‌گیری • روز ${room.dayNumber}`, en: `Voting • Day ${room.dayNumber}`, ar: `التصويت • اليوم ${room.dayNumber}`, tr: `Oylama • Gün ${room.dayNumber}` },
        title: {
          fa: 'زمان دفاعیه و رأی خروج است — حد نصاب خودکار محاسبه می‌شود',
          en: 'Defense & Exit Vote — thresholds are calculated automatically',
          ar: 'وقت الدفاع وتصويت الإقصاء — النصاب محسوب تلقائياً',
          tr: 'Savunma ve Elenme Oylaması — eşikler otomatik hesaplanır',
        },
        sayAloud: {
          fa: '«هرکس به خروج این بازیکن رأی می‌ده دستش رو بالا نگه داره تا بشمارم.»',
          en: '"Raise your hand if you vote to eliminate this player so I can tally."',
          ar: '«من يصوّت لإقصاء هذا اللاعب فليرفع يده لأقوم بالعد.»',
          tr: '"Bu oyuncunun elenmesi için oy verenler ellerini kaldırsın."',
        },
        ctaLabel: {
          fa: 'رفتن به فاز شب',
          en: 'Proceed to Night Phase',
          ar: 'الانتقال إلى مرحلة الليل',
          tr: 'Gece Aşamasına Geç',
        },
        icon: 'moon',
      };
    }

    // INTRO_NIGHT or NIGHT
    return {
      stepIndex: 3,
      badge: {
        fa: room.phase === 'INTRO_NIGHT' ? 'قدم ۴ از ۴ • شب معارفه' : `قدم ۴ از ۴ • شب ${room.dayNumber}`,
        en: room.phase === 'INTRO_NIGHT' ? 'Step 4 of 4 • Intro Night' : `Step 4 of 4 • Night ${room.dayNumber}`,
        ar: room.phase === 'INTRO_NIGHT' ? 'الخطوة ٤ من ٤ • ليلة التعارف' : `الخطوة ٤ من ٤ • الليلة ${room.dayNumber}`,
        tr: room.phase === 'INTRO_NIGHT' ? 'Adım 4/4 • Tanışma Gecesi' : `Adım 4/4 • Gece ${room.dayNumber}`,
      },
      title: {
        fa: 'شهر خوابیده! موتور شب را باز کن تا نقش‌ها را به ترتیب بیدار کنی',
        en: 'City is asleep! Open Night Engine to wake roles in exact order',
        ar: 'المدينة نائمة! افتح محرك الليل لإيقاظ الأدوار بالترتيب',
        tr: 'Şehir uyuyor! Rolleri sırayla uyandırmak için Gece Motorunu açın',
      },
      sayAloud: {
        fa: '«همه چشم‌ها بسته... مافیا بیدار بشه و هدف امشب رو با اشاره نشون بده.»',
        en: '"Everyone eyes closed... Mafia wake up silently and point to your target."',
        ar: '«الجميع يغمضون أعينهم... تستيقظ المافيا بصمت وتختار الهدف.»',
        tr: '"Herkes gözlerini kapatsın... Mafya sessizce uyanıp hedefini göstersin."',
      },
      ctaLabel: {
        fa: 'باز کردن موتور شب 🌙',
        en: 'Open Night Engine 🌙',
        ar: 'فتح محرك الليل 🌙',
        tr: 'Gece Motorunu Aç 🌙',
      },
      icon: 'moon',
    };
  };

  const info = getStepInfo();
  const stepsLabels: Record<Language, string[]> = {
    fa: ['۱. صندلی‌ها', '۲. پخش نقش', '۳. روز و رأی', '۴. شب و طلوع'],
    en: ['1. Seats', '2. Deal', '3. Day & Vote', '4. Night'],
    ar: ['١. المقاعد', '٢. الأدوار', '٣. النهار', '٤. الليل'],
    tr: ['1. Koltuk', '2. Dağıt', '3. Gündüz', '4. Gece'],
  };

  const handleCtaClick = () => {
    soundEngine.playTick();
    if (totalPlayers === 0 && onAddQuickBots) {
      onAddQuickBots();
      return;
    }
    if ((room.phase === 'NIGHT' || room.phase === 'INTRO_NIGHT') && onOpenNightEngine) {
      onOpenNightEngine();
      return;
    }
    if (
      (room.phase === 'DAY_DISCUSSION' || room.phase === 'DAY_ACCUSATION') &&
      onOpenVoting
    ) {
      onOpenVoting();
      return;
    }
    onPrimaryAction();
  };

  const renderIcon = () => {
    switch (info.icon) {
      case 'users':
        return <Users className="w-5 h-5" />;
      case 'shuffle':
        return <Shuffle className="w-5 h-5" />;
      case 'vote':
        return <Vote className="w-5 h-5" />;
      case 'moon':
        return <Moon className="w-5 h-5" />;
      case 'trophy':
        return <Trophy className="w-5 h-5" />;
      default:
        return <Sun className="w-5 h-5" />;
    }
  };

  return (
    <section
      className="mafia-deco-frame p-4 sm:p-5 space-y-3.5"
      dir={isRtl ? 'rtl' : 'ltr'}
      aria-label="God Co-Pilot Assistant"
    >
      {/* Top 4-Step Progress Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black bg-[var(--accent-brass-soft)] text-[var(--accent-brass)] border border-[var(--border-strong)]">
          <Sparkles className="w-3.5 h-3.5" />
          <span>{info.badge[language] || info.badge.fa}</span>
        </span>

        <div className="flex items-center gap-1.5 text-[11px] font-bold overflow-x-auto">
          {(stepsLabels[language] || stepsLabels.fa).map((label, idx) => (
            <span
              key={idx}
              className={`px-2 py-0.5 rounded-full whitespace-nowrap transition-all ${
                idx === info.stepIndex
                  ? 'bg-[var(--accent-brass)] text-[#140d05] font-black'
                  : idx < info.stepIndex
                    ? 'bg-[var(--accent-turquoise-soft)] text-[var(--accent-turquoise)]'
                    : 'text-[var(--text-muted)]'
              }`}
            >
              {label}
            </span>
          ))}
        </div>
      </div>

      {/* Main Co-Pilot Card Body: Clear Guidance + Spoken Cue + Single Primary CTA */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-2 flex-1 min-w-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[var(--accent-brass-soft)] border border-[var(--border-strong)] text-[var(--accent-brass)] flex items-center justify-center shrink-0">
              {renderIcon()}
            </div>
            <h2 className="text-sm sm:text-base font-black text-[var(--text-primary)] leading-snug">
              {info.title[language] || info.title.fa}
            </h2>
          </div>

          <div className="flex items-start gap-2 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
            <MessageCircle className="w-4 h-4 text-[var(--accent-brass)] shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong className="text-[var(--accent-brass)] me-1.5">
                {language === 'en' ? 'Say aloud:' : language === 'ar' ? 'قل بصوت عالٍ:' : language === 'tr' ? 'Sesli söyle:' : 'الان به جمع بگو:'}
              </strong>
              <span>{info.sayAloud[language] || info.sayAloud.fa}</span>
            </p>
          </div>
        </div>

        {/* Single Unmistakable Primary Action CTA */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {totalPlayers === 0 && onAddQuickBots && (
            <button
              type="button"
              onClick={handleCtaClick}
              className="mafia-brass-btn px-5 py-3 text-xs sm:text-sm flex items-center gap-2 cursor-pointer w-full sm:w-auto justify-center"
            >
              <UserPlus className="w-4 h-4" />
              <span>{info.ctaLabel[language] || info.ctaLabel.fa}</span>
            </button>
          )}
          {totalPlayers > 0 && (
            <button
              type="button"
              onClick={handleCtaClick}
              className="mafia-brass-btn px-5 py-3 text-xs sm:text-sm flex items-center gap-2 cursor-pointer w-full sm:w-auto justify-center"
            >
              <span>{info.ctaLabel[language] || info.ctaLabel.fa}</span>
              <Arrow className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
};
