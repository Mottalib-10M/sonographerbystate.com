/** Moteur sonographerbystate.com : comptes du tableau ASRT et frais ARRT/ARDMS lus le 2026-11-13. */
import { describe, expect, it } from 'vitest';
import * as E from '../src/lib/engine/imaging';

describe('états', () => {
  it('51 juridictions, comptes cohérents', () => {
    const c = E.counts();
    expect(c.total).toBe(51);
    expect(c.radL + c.radA + c.radS + c.radN).toBe(51);
    expect(c.read + c.blocked).toBe(51);
    expect(c.sono).toBe(5);
  });
  it('échographie licenciée dans DC, NH, NM, ND, OR', () => {
    expect(E.STATES.filter(E.sonoLicensed).map((s) => s.code).sort()).toEqual(['DC', 'ND', 'NH', 'NM', 'OR']);
  });
  it('table ASRT du 2026-12-10 : 40 juridictions dont 38 licences, 3 standards, 28 opérateurs limités', () => {
    const c = E.counts();
    expect([c.radL + c.radA, c.radL, c.radS, c.radN, c.limited]).toEqual([40, 38, 3, 8, 28]);
  });
  it('Pennsylvanie : licence votée (Act 112 of 2026) mais pas encore exigée', () => {
    const pa = E.byCode('PA');
    expect(E.radKind(pa)).toBe('L');
    expect(E.radShort(pa)).toBe('Not yet');
    expect(E.radAnswer(pa)).toMatch(/^Not yet: Act 112 of 2026/);
    expect(E.feeLine(pa)).toMatch(/^None yet/);
    expect(E.sonoLicensed(pa)).toBe(false);
  });
  it('Alabama : aucune règle, Illinois : accréditation', () => {
    expect(E.radKind(E.byCode('AL'))).toBe('N');
    expect(E.radKind(E.byCode('IL'))).toBe('A');
  });
});
describe('frais', () => {
  it('ARDMS : SPI 275 + spécialité 300', () => {
    expect(E.ardmsCost(1)).toBe(575);
    expect(E.ardmsCost(2, 2, 1)).toBe(275 * 2 + 300 * 3);
  });
  it('ARRT : primaire 225', () => {
    expect(E.arrtCost(1, 0, 0)).toBe(225);
    expect(E.arrtCost(1, 1, 1)).toBe(225 + 225 + 450);
  });
});
describe('écoles', () => {
  it('programmes filtrés aux 51 juridictions, triés', () => {
    expect(E.PROGRAMS.every((p) => E.STATES.some((s) => s.code === p.st))).toBe(true);
    const tx = E.programsOf('TX', 'sono');
    for (let i = 1; i < tx.length; i++) expect(tx[i - 1].n).toBeGreaterThanOrEqual(tx[i].n);
  });
});

describe('moving to another state: the career of the page decides the first answer', () => {
  it('rad tech page starts on the radiologic technologist, and its answers differ from the sonographer ones', async () => {
    const { getTool } = await import('../src/lib/tool-specs');
    const page = (await import('../src/content/pages/rad-tech-license-another-state')).default;
    const spec = getTool(page.tool, page.toolArg);
    const def = Object.fromEntries(spec.inputs.map((i) => [i.id, i.def]));
    expect(def).toMatchObject({ st: 'OH', to: 'TX', cip: 'rad' });
    const run = (o: Record<string, string>) => spec.run({ ...def, ...o });
    expect(run({}).label).toBe('Radiologic technologist · Ohio → Texas: new state credential');
    expect(run({ to: 'CA' })).toMatchObject({ value: 'Yes', sub: 'Apply to California Department of Public Health, Radiologic Health Branch' });
    expect(run({ to: 'CA', cip: 'sono' })).toMatchObject({ value: 'No', label: 'Sonographer · Ohio → California: new state credential' });
    expect(run({ to: 'AL' }).value).toBe('No');
    expect(run({ to: 'CA' }).links![0]).toEqual(['/en/california-rad-tech-license/', 'California: fee, agency and schools']);
    expect(run({ st: 'CA', to: 'OH' }).links![0][0]).toBe('/en/ohio-rad-tech-license/');
    expect(run({ to: 'OH' }).value).toBe('Same state');
  });
});
