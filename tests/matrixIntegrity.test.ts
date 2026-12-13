import { describe, it, expect } from 'vitest';
import { MATRIX_SCENARIOS, pair } from '../src/data/matrixData';
import { getLocalizedMatrixScenarios, getLocalizedCellDetail } from '../src/utils/matrixLocalization';

describe('Interactive Role-vs-Role Clash Matrix Integrity', () => {
  it('populates cellMap on all 17 scenarios via getLocalizedMatrixScenarios for every language', () => {
    for (const lang of ['fa', 'en', 'ar', 'tr'] as const) {
      const scenarios = getLocalizedMatrixScenarios(lang);
      expect(scenarios.length).toBeGreaterThanOrEqual(17);
      for (const sc of scenarios) {
        expect(sc.cellMap, `Missing cellMap for ${sc.id} (${lang})`).toBeDefined();
        expect(Object.keys(sc.cellMap || {}).length).toBeGreaterThan(0);
      }
    }
  });

  it('covers 100% of diagonal and off-diagonal role intersections across all 17 scenarios', () => {
    expect(MATRIX_SCENARIOS.length).toBe(17);

    for (const sc of MATRIX_SCENARIOS) {
      const roleIds = new Set(sc.roles.map(r => r.id));
      expect(roleIds.size, `Duplicate role IDs in ${sc.id}`).toBe(sc.roles.length);

      for (let i = 0; i < sc.roles.length; i++) {
        const ra = sc.roles[i];
        const diagText = sc.cellMap?.[pair(ra.id, ra.id)];
        expect(diagText && diagText.trim().length >= 10, `Missing/short self rule for ${sc.id}:${ra.id}`).toBe(true);

        for (let j = i + 1; j < sc.roles.length; j++) {
          const rb = sc.roles[j];
          const text = sc.cellMap?.[pair(ra.id, rb.id)];
          expect(text && text.trim().length >= 15, `Missing/short rule for ${sc.id}:${ra.id} x ${rb.id}`).toBe(true);
        }
      }
    }
  });

  it('enforces key Iranian Mafia tournament rules accurately', () => {
    const faScenarios = getLocalizedMatrixScenarios('fa');

    // Negotiation: Negotiator x Detective
    const neg = faScenarios.find(s => s.id === 'negotiation')!;
    const mkDt = neg.cellMap?.[pair('mk', 'dt')] || '';
    expect(mkDt).toContain('غیرمجاز');
    expect(mkDt).toContain('کارآگاه');
    expect(getLocalizedCellDetail(neg, 'mk', 'dt', mkDt, 'fa')).not.toContain('هیچ تلاقی مستقیمی ندارند');

    // Negotiation: Negotiator x Journalist
    const mkKh = neg.cellMap?.[pair('mk', 'kh')] || '';
    expect(mkKh).toContain('غیرمجاز');

    // Godfather: Saul Goodman x Doctor Watson
    const gf = faScenarios.find(s => s.id === 'godfather')!;
    const sgDv = gf.cellMap?.[pair('sg', 'dv')] || '';
    expect(sgDv).toContain('غیرمجاز');

    // Dentist: Sniper x Simple Citizen must warn of fireback
    const dn = faScenarios.find(s => s.id === 'dentist')!;
    const snSh = dn.cellMap?.[pair('sn3', 'sh2')] || '';
    expect(snSh).toContain('فایربک');
  });
});
