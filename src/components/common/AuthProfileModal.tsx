import React, { useState, useEffect } from 'react';
import { 
  LogOut, ShieldCheck, User, CheckCircle2, 
  Trash2, Loader2, Activity, FileText, Terminal, CheckSquare, Bot 
} from 'lucide-react';
import { 
  auth, 
  googleProvider, 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged, 
  db, 
  doc, 
  deleteDoc, 
  collection, 
  getDocs, 
  query, 
  where 
} from '../../lib/firebase';
import type { User as FirebaseUser } from '../../lib/firebase';
import { isSuperAdmin } from '../../utils/authPermissions';

interface AuthProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  language?: string;
  onOpenAutomatedQA?: () => void;
  onOpenFullGameReport?: () => void;
  onOpenTestBench?: () => void;
  onOpenUserStories?: () => void;
  onOpenAiScenarioBuilder?: () => void;
}

export const AuthProfileModal: React.FC<AuthProfileModalProps> = ({
  isOpen,
  onClose,
  language = 'fa',
  onOpenAutomatedQA,
  onOpenFullGameReport,
  onOpenTestBench,
  onOpenUserStories,
  onOpenAiScenarioBuilder
}) => {
  const isEn = language === 'en';
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    // The sign-in is shared with the other games on this site. An anonymous session belongs to
    // one of them, so it does not count as an account here, and nothing is written on sign-in.
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser && !currentUser.isAnonymous ? currentUser : null);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setMessage(null);
    try {
      await signInWithPopup(auth, googleProvider);
      setMessage(isEn ? 'Signed in with Google successfully!' : 'ورود با حساب گوگل با موفقیت انجام شد!');
    } catch (err: any) {
      console.error('Sign-in error:', err);
      setMessage(err.message || (isEn ? 'Error during login process' : 'خطا در فرآیند ورود به سیستم'));
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setUser(null);
      setMessage(isEn ? 'Signed out successfully.' : 'با موفقیت خارج شدید.');
    } catch (err) {
      console.error('Sign out error:', err);
    }
  };

  // Earlier versions stored a profile and save markers in Firestore. Nothing new is written there.
  const handleDeleteCloudData = async () => {
    if (!user) return;
    setDeleting(true);
    setMessage(null);
    try {
      const notes = await getDocs(query(collection(db, 'savedNotes'), where('userId', '==', user.uid)));
      await Promise.all(notes.docs.map((note) => deleteDoc(note.ref)));
      await deleteDoc(doc(db, 'users', user.uid));
      setMessage(isEn ? 'Your Miz Khoda cloud data has been deleted.' : 'داده‌های ابری شما در میز خدا پاک شد.');
    } catch (err) {
      console.error('Error deleting cloud data:', err);
      setMessage(isEn ? 'Could not delete the data. Check your connection and try again.' : 'پاک کردن انجام نشد. اینترنت را بررسی کنید و دوباره امتحان کنید.');
    } finally {
      setDeleting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        className="relative w-full max-w-md bg-[#0d121d] border border-amber-500/30 rounded-2xl p-6 shadow-2xl text-slate-100 overflow-hidden"
        dir={language === 'fa' || language === 'ar' ? 'rtl' : 'ltr'}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-inner">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-lg text-white">
                {isEn ? 'Account & Privacy' : 'حساب و حریم خصوصی'}
              </h3>
              <p className="text-xs text-slate-400">
                {isEn ? 'You do not need an account to run a game' : 'برای گرداندن بازی به حساب نیاز ندارید'}
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Status Message */}
        {message && (
          <div className="mb-4 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-amber-400" />
            <span>{message}</span>
          </div>
        )}

        {/* User Card or Login Button */}
        {loading ? (
          <div className="py-8 flex flex-col items-center justify-center gap-3 text-slate-400">
            <Loader2 className="w-6 h-6 animate-spin text-amber-400" />
            <span className="text-xs">{isEn ? 'Loading authentication info...' : 'در حال بارگذاری اطلاعات احراز هویت...'}</span>
          </div>
        ) : user ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-white/5 border border-white/10 flex items-center gap-3">
              {user.photoURL ? (
                <img 
                  src={user.photoURL} 
                  alt={user.displayName || (isEn ? 'Profile' : 'پروفایل')} 
                  className="w-12 h-12 rounded-full border-2 border-amber-500/50 object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold text-lg">
                  {user.displayName?.charAt(0) || 'U'}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-black text-sm text-white truncate">{user.displayName || (isEn ? 'Unnamed User' : 'کاربر بدون نام')}</span>
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                </div>
                <p className="text-xs text-slate-400 truncate">{user.email}</p>
              </div>
            </div>

            {/* Exclusive Super Admin Command Dock */}
            {isSuperAdmin(user) && (
              <div className="p-3.5 rounded-2xl bg-gradient-to-br from-[#121726] via-[#090d18] to-black border border-amber-500/40 shadow-xl space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-base">🕵️‍♂️</span>
                    <span className="text-xs font-black text-amber-300">
                      {isEn ? 'Super Admin Clearance (Level 5)' : 'دسترسی اختصاصی مدیر کل سیستم (سطح ۵)'}
                    </span>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 font-mono font-bold border border-amber-500/30">
                    ADMIN ONLY
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  {isEn 
                    ? 'Exclusive access to automated QA suites, test reports, and game content management tools:'
                    : 'امکانات و ابزارهای محرمانه این حساب (آزمون‌های خودکار، نتایج تست و معمار سناریو):'}
                </p>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  {onOpenAutomatedQA && (
                    <button
                      onClick={() => {
                        onClose();
                        onOpenAutomatedQA();
                      }}
                      className="p-2.5 rounded-xl bg-white/5 hover:bg-amber-500/15 border border-white/10 hover:border-amber-500/30 text-right text-xs font-bold text-amber-300 transition-all flex items-center gap-2 cursor-pointer active:scale-95"
                    >
                      <Activity className="w-4 h-4 text-amber-400 shrink-0" />
                      <span className="truncate">{isEn ? 'Automated QA' : 'آزمون‌های خودکار QA'}</span>
                    </button>
                  )}
                  {onOpenFullGameReport && (
                    <button
                      onClick={() => {
                        onClose();
                        onOpenFullGameReport();
                      }}
                      className="p-2.5 rounded-xl bg-white/5 hover:bg-emerald-500/15 border border-white/10 hover:border-emerald-500/30 text-right text-xs font-bold text-emerald-300 transition-all flex items-center gap-2 cursor-pointer active:scale-95"
                    >
                      <FileText className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span className="truncate">{isEn ? 'Full Test Report' : 'گزارش تست ۱۸ نفره'}</span>
                    </button>
                  )}
                  {onOpenTestBench && (
                    <button
                      onClick={() => {
                        onClose();
                        onOpenTestBench();
                      }}
                      className="p-2.5 rounded-xl bg-white/5 hover:bg-cyan-500/15 border border-white/10 hover:border-cyan-500/30 text-right text-xs font-bold text-cyan-300 transition-all flex items-center gap-2 cursor-pointer active:scale-95"
                    >
                      <Terminal className="w-4 h-4 text-cyan-400 shrink-0" />
                      <span className="truncate">{isEn ? 'Test Bench' : 'میز تست و بات‌ها'}</span>
                    </button>
                  )}
                  {onOpenUserStories && (
                    <button
                      onClick={() => {
                        onClose();
                        onOpenUserStories();
                      }}
                      className="p-2.5 rounded-xl bg-white/5 hover:bg-indigo-500/15 border border-white/10 hover:border-indigo-500/30 text-right text-xs font-bold text-indigo-300 transition-all flex items-center gap-2 cursor-pointer active:scale-95"
                    >
                      <CheckSquare className="w-4 h-4 text-indigo-400 shrink-0" />
                      <span className="truncate">{isEn ? 'User Stories' : 'داستان‌های کاربری'}</span>
                    </button>
                  )}
                  {onOpenAiScenarioBuilder && (
                    <button
                      onClick={() => {
                        onClose();
                        onOpenAiScenarioBuilder();
                      }}
                      className="col-span-2 p-2.5 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/30 text-right text-xs font-bold text-purple-300 transition-all flex items-center justify-between cursor-pointer active:scale-95"
                    >
                      <div className="flex items-center gap-2">
                        <Bot className="w-4 h-4 text-purple-400 shrink-0" />
                        <span>{isEn ? 'AI Content & Scenario Architect' : 'معمار سناریو و مدیریت محتوای بازی (Gemini)'}</span>
                      </div>
                      <span>→</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            <p className="text-xs text-slate-300 leading-relaxed">
              {isEn
                ? 'Your games stay on this device. Earlier versions may have stored your name, email, photo link and save records in the cloud. You can delete them here.'
                : 'بازی‌های شما روی همین دستگاه می‌مانند. نسخه‌های قبلی ممکن است نام، ایمیل، نشانی عکس و فهرست ذخیره‌های شما را در فضای ابری نگه داشته باشند. اینجا می‌توانید پاکشان کنید.'}
            </p>
            <button
              onClick={handleDeleteCloudData}
              disabled={deleting}
              className="w-full py-2.5 px-4 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 font-black text-xs flex items-center justify-center gap-2 transition-all disabled:opacity-50 cursor-pointer"
            >
              {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
              <span>{isEn ? 'Delete my Miz Khoda cloud data' : 'پاک کردن داده‌های ابری من در میز خدا'}</span>
            </button>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              {isEn
                ? 'The sign-in itself is shared with the Dour games on this site. This button does not delete it, and logging out here logs you out there too.'
                : 'خودِ حساب ورود با بازی‌های «دور» در همین سایت مشترک است. این دکمه آن را پاک نمی‌کند و خروج از اینجا، خروج از آن بازی‌ها هم هست.'}
            </p>

            {/* Sign Out */}
            <button
              onClick={handleSignOut}
              className="w-full py-2 rounded-xl bg-white/5 hover:bg-rose-500/10 text-slate-300 hover:text-rose-300 border border-white/10 hover:border-rose-500/30 font-bold text-xs flex items-center justify-center gap-2 transition-colors mt-2 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{isEn ? 'Log Out' : 'خروج از حساب کاربری'}</span>
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-xs text-slate-300 leading-relaxed">
              {isEn
                ? 'Player names, roles, games and settings stay in this browser and are not sent to us. Sign in only if you want to delete data an earlier version stored in the cloud, or if you manage this app.'
                : 'نام بازیکنان، نقش‌ها، بازی‌ها و تنظیمات در همین مرورگر می‌مانند و برای ما فرستاده نمی‌شوند. فقط وقتی وارد شوید که بخواهید داده‌های نسخه‌های قبلی را از فضای ابری پاک کنید، یا مدیر برنامه باشید.'}
            </p>

            <button
              onClick={handleGoogleSignIn}
              className="w-full py-3 px-4 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-black text-xs flex items-center justify-center gap-3 transition-all shadow-lg hover:shadow-xl cursor-pointer"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
              </svg>
              <span>{isEn ? 'Sign in with Google' : 'ورود با حساب گوگل (Google Sign-In)'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
