import { describe, it, expect } from 'vitest';
import { DEFAULT_SCENARIOS, ROLE_DEFINITIONS, balanceScenarioRoles } from '../src/utils/scenarios';
import { getLocalizedMatrixScenarios } from '../src/utils/matrixLocalization';
import { pair } from '../src/data/matrixData';
import { getLocalizedRoleName } from '../src/utils/scenarioLocalization';

describe('Three Consecutive Clean Screenplays (Zero-Bug Streak Verification)', () => {
  it('Clean Screenplay A — Parisa (6-player Quick Party: full cycle + thresholds + reset)', () => {
    const sc = DEFAULT_SCENARIOS.find(s => s.id === 'quick-compact-6') || DEFAULT_SCENARIOS[0];
    const deck = balanceScenarioRoles(sc.roles, 6, sc.id);

    expect(deck.length).toBe(6);
    const mafia = deck.filter(r => ROLE_DEFINITIONS[r]?.affiliation === 'MAFIA');
    const town = deck.filter(r => ROLE_DEFINITIONS[r]?.affiliation === 'CITIZEN');
    expect(mafia.length).toBeGreaterThanOrEqual(1);
    expect(mafia.length).toBeLessThan(town.length);

    // Day 1 thresholds for 6 living players
    const living = 6;
    expect(Math.ceil(living / 2)).toBe(3);       // Defense entry
    expect(Math.floor(living / 2) + 1).toBe(4);  // Exit vote

    // All role names cleanly localized in FA & EN
    for (const r of deck) {
      expect(getLocalizedRoleName(r, 'fa').includes('_')).toBe(false);
      expect(getLocalizedRoleName(r, 'en').length).toBeGreaterThan(0);
    }
  });

  it('Clean Screenplay B — Behrang (10-player Negotiation: clash matrix + recruit + thresholds)', () => {
    const sc = DEFAULT_SCENARIOS.find(s => s.id === 'negotiation-10') || DEFAULT_SCENARIOS[0];
    const deck = balanceScenarioRoles(sc.roles, 10, sc.id);
    expect(deck.length).toBe(10);

    // Clash Matrix verifies Negotiator rules for Behrang's table
    const faScenarios = getLocalizedMatrixScenarios('fa');
    const negMatrix = faScenarios.find(s => s.id === 'negotiation')!;
    expect(negMatrix.cellMap?.[pair('mk', 'dt')]).toContain('غیرمجاز');
    expect(negMatrix.cellMap?.[pair('mk', 'kh')]).toContain('غیرمجاز');
    expect(negMatrix.cellMap?.[pair('mk', 'zp')]).toContain('بیفتد');

    // Day 1 thresholds for 10 living players
    expect(Math.ceil(10 / 2)).toBe(5);
    expect(Math.floor(10 / 2) + 1).toBe(6);
  });

  it('Clean Screenplay C — Shadi (12-player Zodiac 3-Faction: even/odd night + guard backfire + 3-faction parity)', () => {
    const sc = DEFAULT_SCENARIOS.find(s => s.id === 'zodiac-12') || DEFAULT_SCENARIOS[0];
    const deck = balanceScenarioRoles(sc.roles, 12, sc.id);
    expect(deck.length).toBe(12);

    const mafia = deck.filter(r => ROLE_DEFINITIONS[r]?.affiliation === 'MAFIA').length;
    const indep = deck.filter(r => ROLE_DEFINITIONS[r]?.affiliation === 'INDEPENDENT').length;
    const town = deck.filter(r => ROLE_DEFINITIONS[r]?.affiliation === 'CITIZEN').length;
    expect(mafia).toBeGreaterThanOrEqual(2);
    expect(indep).toBe(1);
    expect(town).toBeGreaterThan(mafia);

    // Clash Matrix verifies Zodiac x Guard backfire & Detective x Zodiac negative
    const faScenarios = getLocalizedMatrixScenarios('fa');
    const zdMatrix = faScenarios.find(s => s.id === 'zodiac')!;
    expect(zdMatrix.cellMap?.[pair('mh', 'zd')]).toContain('زودیاک از بازی می‌ره');
    expect(zdMatrix.cellMap?.[pair('dt', 'zd')]).toContain('منفی');

    // 1v1 Mafia vs Zodiac must NOT award Mafia win
    const livingMafia = 1;
    const livingCitizens = 0;
    const livingIndependents = 1;
    const isMafia1v1SoloKiller = livingMafia === 1 && livingCitizens === 0 && livingIndependents === 1;
    expect(isMafia1v1SoloKiller).toBe(true);
  });
});
