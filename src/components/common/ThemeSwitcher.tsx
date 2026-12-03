import React, { useEffect, useState } from 'react';
import { Language } from '../../types/mafia';
import { soundEngine } from '../../utils/audioSynth';

export type MafiaUiTheme = 'velvet' | 'parlour' | 'dossier';

const THEME_STORAGE_KEY = 'mafia_ui_theme';

export function getSavedTheme(): MafiaUiTheme {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'velvet' || saved === 'parlour' || saved === 'dossier') {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return 'velvet';
}

export function applyUiTheme(theme: MafiaUiTheme) {
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-theme', theme);
  }
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // ignore
  }
}

interface ThemeSwitcherProps {
  language: Language;
  compact?: boolean;
  onThemeChange?: (theme: MafiaUiTheme) => void;
}

const THEMES: {
  id: MafiaUiTheme;
  icon: string;
  swatch: string;
  labels: Record<Language, string>;
}[] = [
  {
    id: 'velvet',
    icon: '🎭',
    swatch: '#e5b454',
    labels: { fa: 'مخمل و طلا', en: 'Velvet', ar: 'مخمل وذهب', tr: 'Kadife' },
  },
  {
    id: 'parlour',
    icon: '♣️',
    swatch: '#16a388',
    labels: { fa: 'میز سبز', en: 'Parlour', ar: 'طاولة خضراء', tr: 'Yeşil Masa' },
  },
  {
    id: 'dossier',
    icon: '📜',
    swatch: '#f4eee2',
    labels: { fa: 'پرونده روشن', en: 'Dossier', ar: 'ملف فاتح', tr: 'Açık Dosya' },
  },
];

export const ThemeSwitcher: React.FC<ThemeSwitcherProps> = ({
  language,
  compact = false,
  onThemeChange,
}) => {
  const [theme, setTheme] = useState<MafiaUiTheme>(() => getSavedTheme());

  useEffect(() => {
    applyUiTheme(theme);
  }, [theme]);

  const handleSelect = (next: MafiaUiTheme) => {
    soundEngine.playTick();
    setTheme(next);
    applyUiTheme(next);
    onThemeChange?.(next);
  };

  return (
    <div
      className="inline-flex items-center gap-1 p-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
      role="group"
      aria-label="Theme Switcher"
    >
      {THEMES.map((item) => {
        const active = theme === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => handleSelect(item.id)}
            title={item.labels[language] || item.labels.fa}
            className={`inline-flex items-center gap-1.5 rounded-full transition-all cursor-pointer ${
              compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-xs'
            } font-bold ${
              active
                ? 'bg-[var(--accent-brass)] text-[#140d05] shadow-sm'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <span
              className="w-2.5 h-2.5 rounded-full border border-black/30 shrink-0"
              style={{ backgroundColor: item.swatch }}
            />
            {!compact && <span className="hidden sm:inline">{item.labels[language] || item.labels.fa}</span>}
          </button>
        );
      })}
    </div>
  );
};
