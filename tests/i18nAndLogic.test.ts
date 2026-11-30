import { describe, expect, test } from 'vitest';
import { translations, isRtlLanguage, getTranslation, getLocaleCode } from '../src/utils/translations';
import { ROLE_DEFINITIONS } from '../src/utils/scenarios';
import { getCompleteRoleInfo } from '../src/utils/rolesDatabase';
import { Language } from '../src/types/mafia';

const ALL_LANGS: Language[] = ['fa', 'en', 'ar', 'tr'];

describe('i18n 4-language parity & helpers', () => {
  test('all 4 languages have identical key sets with no missing keys', () => {
    const faKeys = Object.keys(translations.fa).sort();
    for (const lang of ['en', 'ar', 'tr'] as Language[]) {
      const langKeys = Object.keys(translations[lang]).sort();
      expect(langKeys, `key mismatch for ${lang}`).toEqual(faKeys);
    }
  });

  test('previously missing component keys exist in all 4 languages', () => {
    const requiredKeys = [
      'language',
      'title',
      'subtitle',
      'save',
      'alive',
      'eliminated',
      'foul',
      'tabRuleSearch',
      'gameProfile',
      'scenarioTable17',
      'tableRules',
      'confirmAccuseBtn',
      'qrCodeRoomTitle',
      'copyDirectLink',
      'mayorVetoBtn',
      'lastMoveCardTitle',
      'holdToRevealRole',
      'drunkBlockedBadge',
      'hostSecretNoteHint',
    ];
    for (const lang of ALL_LANGS) {
      for (const key of requiredKeys) {
        expect(translations[lang][key], `${lang}.${key}`).toBeTruthy();
      }
    }
  });

  test('isRtlLanguage maps fa/ar to RTL and en/tr to LTR', () => {
    expect(isRtlLanguage('fa')).toBe(true);
    expect(isRtlLanguage('ar')).toBe(true);
    expect(isRtlLanguage('en')).toBe(false);
    expect(isRtlLanguage('tr')).toBe(false);
  });

  test('getLocaleCode returns proper BCP-47 locale for all 4 languages', () => {
    expect(getLocaleCode('fa')).toBe('fa-IR');
    expect(getLocaleCode('en')).toBe('en-US');
    expect(getLocaleCode('ar')).toBe('ar-SA');
    expect(getLocaleCode('tr')).toBe('tr-TR');
  });

  test('getTranslation interpolates placeholder tokens', () => {
    expect(getTranslation('en', 'scenarioCardsCount', { count: 10 })).toBe('10 Cards');
    expect(getTranslation('fa', 'scenarioCardsCount', { count: 10 })).toBe('10 کارت');
  });

  test('getCompleteRoleInfo returns non-empty localized names in all 4 languages for every role', () => {
    for (const roleId of Object.keys(ROLE_DEFINITIONS)) {
      for (const lang of ALL_LANGS) {
        const info = getCompleteRoleInfo(roleId, lang);
        expect(info.localizedName, `${roleId} (${lang})`).toBeTruthy();
        expect(info.localizedName.startsWith('role_'), `${roleId} (${lang}) should not leak raw key`).toBe(false);
        expect(info.localizedAffiliation, `${roleId} aff (${lang})`).toBeTruthy();
      }
    }
  });
});
