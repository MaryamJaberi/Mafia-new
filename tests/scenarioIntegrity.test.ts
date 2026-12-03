import { describe, expect, test } from 'vitest';
import {
  DEFAULT_SCENARIOS,
  validateScenario,
  balanceScenarioRoles,
} from '../src/utils/scenarios';

describe('pure Mafia scenario integrity & auto-balancing', () => {
  test('every built-in scenario scales cleanly across 6..18 players via balanceScenarioRoles', () => {
    const classic = DEFAULT_SCENARIOS.find((s) => s.id === 'classic-10')!;
    for (const n of [6, 8, 9, 10, 12, 15, 18]) {
      const scaled = balanceScenarioRoles(classic.roles, n, classic.id);
      expect(scaled).toHaveLength(n);
      const v = validateScenario(scaled, n);
      expect(v.errors).toEqual([]);
      expect(v.isValid).toBe(true);
      expect(v.roleCounts.mafia).toBeGreaterThan(0);
      expect(v.roleCounts.mafia).toBeLessThan(v.roleCounts.citizen);
    }
  });

  test('validateScenario rejects duplicate unique roles and mafia majority', () => {
    const dup = validateScenario(['GODFATHER', 'GODFATHER', 'DOCTOR', 'DETECTIVE', 'CITIZEN_SIMPLE', 'CITIZEN_SIMPLE']);
    expect(dup.isValid).toBe(false);
    expect(dup.duplicateUniqueRoles).toContain('GODFATHER');

    const majority = validateScenario(['GODFATHER', 'DOCTOR_LECTER', 'NATASHA', 'CITIZEN_SIMPLE', 'CITIZEN_SIMPLE']);
    expect(majority.isValid).toBe(false);
    expect(majority.errors.length).toBeGreaterThan(0);
  });
});
