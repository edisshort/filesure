import { describe, expect, it } from 'vitest';
import { analyzeFilingsInput, parseFilingDate } from './analyzer';
import { DATA_PRESETS, DEFAULT_TARANGINI_JSON } from './presets';

describe('parseFilingDate', () => {
  it('parses standard ISO dates without flagging format issues', () => {
    const res = parseFilingDate('2019-10-29');
    expect(res.iso).toBe('2019-10-29');
    expect(res.nonStandardFormat).toBe(false);
  });

  it('parses DD/MM/YYYY dates and flags format issue', () => {
    const res = parseFilingDate('29/10/2019');
    expect(res.iso).toBe('2019-10-29');
    expect(res.nonStandardFormat).toBe(true);
  });

  it('rejects impossible calendar dates', () => {
    const res = parseFilingDate('2021-02-30');
    expect(res.iso).toBeNull();
  });
});

describe('analyzeFilingsInput on Tarangini Packaging sample', () => {
  const result = analyzeFilingsInput(DEFAULT_TARANGINI_JSON);

  it('parses company metadata and active/former directors', () => {
    expect(result.status).toBe('ok');
    expect(result.companyName).toBe('Tarangini Packaging Private Limited');
    expect(result.incorporationDate).toBe('2016-07-11');
    expect(result.initialCapitalInr).toBe(100000);
    expect(result.totalEquityRaisedInr).toBe(4500000);
    expect(result.currentDirectors).toEqual(['Meera Joshi', 'Farah Khan']);
    expect(result.formerDirectors).toEqual(['Arvind Rao']);
    expect(result.latestShareholders).toBe(5);
  });

  it('deduplicates S1081 and flags non-standard date format', () => {
    expect(result.duplicatesRemoved).toHaveLength(1);
    expect(result.duplicatesRemoved[0].id).toBe('S1081');
    expect(result.issues.some((i) => i.category === 'duplicate')).toBe(true);
    expect(result.issues.some((i) => i.category === 'date_format')).toBe(true);
  });

  it('resolves revised accounts for FY 2021-22 (S1171 supersedes S1166)', () => {
    const fy2122 = result.financialYears.find((r) => r.financialYear === '2021-22');
    expect(fy2122).toBeDefined();
    expect(fy2122?.isRevised).toBe(true);
    expect(fy2122?.activeFilingId).toBe('S1171');
    expect(fy2122?.revenueInr).toBeCloseTo(41290000);
    expect(fy2122?.profitInr).toBeCloseTo(2980000);
    expect(fy2122?.supersededFiling?.id).toBe('S1166');
    expect(result.issues.some((i) => i.category === 'revision')).toBe(true);
  });

  it('inserts an explicit missing row for FY 2020-21', () => {
    const fy2021 = result.financialYears.find((r) => r.financialYear === '2020-21');
    expect(fy2021).toBeDefined();
    expect(fy2021?.isMissing).toBe(true);
    expect(result.stats.missingYearsCount).toBe(1);
  });

  it('detects suspected unit mislabeling in FY 2023-24 (S1239)', () => {
    const fy2324 = result.financialYears.find((r) => r.financialYear === '2023-24');
    expect(fy2324).toBeDefined();
    expect(fy2324?.hasSuspectedUnitError).toBe(true);
    expect(fy2324?.revenueInr).toBeCloseTo(891000);
    expect(fy2324?.adjustedRevenueInr).toBeCloseTo(89100000);
    expect(fy2324?.adjustedProfitInr).toBeCloseTo(7700000);
    expect(result.issues.some((i) => i.category === 'unit_error')).toBe(true);
  });

  it('detects loan repayment before registration (S1190 vs S1102)', () => {
    expect(result.loans).toHaveLength(1);
    expect(result.loans[0].status).toBe('date_conflict');
    expect(result.loans[0].registeredFilingId).toBe('S1102');
    expect(result.loans[0].repaidFilingId).toBe('S1190');
    expect(result.issues.some((i) => i.category === 'date_paradox')).toBe(true);
  });

  it('flags mixed units and out-of-order entries', () => {
    expect(result.issues.some((i) => i.category === 'mixed_units')).toBe(true);
    expect(result.issues.some((i) => i.category === 'ordering')).toBe(true);
  });
});

describe('analyzeFilingsInput edge cases', () => {
  it('handles empty string and empty filings array', () => {
    expect(analyzeFilingsInput('   ').status).toBe('empty');
    const emptyPreset = DATA_PRESETS.find((p) => p.id === 'empty')!;
    const res = analyzeFilingsInput(emptyPreset.json);
    expect(res.status).toBe('empty');
    expect(res.companyName).toBe('Newly Registered Ventures Private Limited');
  });

  it('handles malformed JSON gracefully', () => {
    const brokenPreset = DATA_PRESETS.find((p) => p.id === 'invalid-json')!;
    const res = analyzeFilingsInput(brokenPreset.json);
    expect(res.status).toBe('error');
    expect(res.errorMessage).toContain('Invalid JSON');
  });

  it('handles partially corrupted data without crashing', () => {
    const partialPreset = DATA_PRESETS.find((p) => p.id === 'partial-invalid')!;
    const res = analyzeFilingsInput(partialPreset.json);
    expect(res.status).toBe('ok');
    expect(res.skippedRecords.length).toBe(2);
    expect(res.timeline.length).toBe(2);
  });

  it('handles very long dataset (90+ filings, 21 years)', () => {
    const longPreset = DATA_PRESETS.find((p) => p.id === 'very-long')!;
    const res = analyzeFilingsInput(longPreset.json);
    expect(res.status).toBe('ok');
    expect(res.timeline.length).toBeGreaterThan(70);
    expect(res.financialYears.length).toBe(21);
    expect(res.stats.missingYearsCount).toBe(1);
  });
});
