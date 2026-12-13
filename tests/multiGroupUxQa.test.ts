import { describe, it, expect } from 'vitest';
import { DEFAULT_SCENARIOS, ROLE_DEFINITIONS, balanceScenarioRoles } from '../src/utils/scenarios';
import { getLocalizedRoleName } from '../src/utils/scenarioLocalization';
import { RoleId } from '../src/types/mafia';

describe('Multi-Group QA & Cold-Start Balance Verification (6p, 7p, 10p, 11p, 12p, 15p)', () => {
  const groupCases = [
    { label: '6-player Quick Party', scenarioId: 'quick-compact-6', count: 6 },
    { label: '7-player Beginner Classic', scenarioId: 'classic-10', count: 7 },
    { label: '10-player Classic / Negotiation', scenarioId: 'classic-10', count: 10 },
    { label: '11-player Godfather TV', scenarioId: 'godfather-11', count: 11 },
    { label: '12-player Zodiac', scenarioId: 'zodiac-12', count: 12 },
    { label: '15-player Large Group', scenarioId: 'classic-10', count: 15 },
  ];

  for (const gc of groupCases) {
    it(`balances ${gc.label} (${gc.count} seats) cleanly with valid Mafia < Non-Mafia ratio`, () => {
      const sc = DEFAULT_SCENARIOS.find(s => s.id === gc.scenarioId) || DEFAULT_SCENARIOS[0];
      const roles = balanceScenarioRoles(sc.roles, gc.count, sc.id);

      expect(roles.length).toBe(gc.count);

      const mafiaCount = roles.filter(r => ROLE_DEFINITIONS[r]?.affiliation === 'MAFIA').length;
      const nonMafiaCount = roles.length - mafiaCount;

      expect(mafiaCount, `${gc.label} must have at least 1 Mafia`).toBeGreaterThanOrEqual(1);
      expect(mafiaCount, `${gc.label} Mafia must be strictly less than Non-Mafia`).toBeLessThan(nonMafiaCount);
    });
  }

  it('localizes every role in Lobby dropdown to Persian without raw English keys', () => {
    const allRoleIds = Object.keys(ROLE_DEFINITIONS) as RoleId[];
    for (const rId of allRoleIds) {
      const faName = getLocalizedRoleName(rId, 'fa');
      expect(faName && faName.trim().length > 0, `Empty Persian role name for ${rId}`).toBe(true);
      expect(faName.includes('_'), `Raw underscore key leaked in Persian for ${rId}: ${faName}`).toBe(false);
    }
  });
});
