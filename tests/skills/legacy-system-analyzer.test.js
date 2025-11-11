/**
 * Tests for Legacy System Analyzer
 */

import { LegacySystemAnalyzer } from '../../src/skills/legacy-system-analyzer.js';
import { mockRepository, mockLegacyAnalysis } from '../setup.js';

describe('LegacySystemAnalyzer', () => {
  let analyzer;

  beforeEach(() => {
    analyzer = new LegacySystemAnalyzer({
      analysisDepth: 'standard'
    });
  });

  test('should initialize with default options', () => {
    expect(analyzer).toBeDefined();
    expect(analyzer.options.analysisDepth).toBe('standard');
  });

  test('should calculate risk level from complexity', () => {
    expect(analyzer.getRiskLevelFromComplexity(25)).toBe('CRITICAL');
    expect(analyzer.getRiskLevelFromComplexity(18)).toBe('HIGH');
    expect(analyzer.getRiskLevelFromComplexity(12)).toBe('MEDIUM');
    expect(analyzer.getRiskLevelFromComplexity(8)).toBe('LOW');
  });

  test('should calculate effort hours for code smells', () => {
    expect(analyzer.getEffortHoursForSmell('LongMethod')).toBe(4);
    expect(analyzer.getEffortHoursForSmell('DeepNesting')).toBe(6);
    expect(analyzer.getEffortHoursForSmell('DuplicatedCode')).toBe(8);
  });

  test('should calculate effort hours for security issues', () => {
    expect(analyzer.getEffortHoursForSecurity('CRITICAL')).toBe(40);
    expect(analyzer.getEffortHoursForSecurity('HIGH')).toBe(16);
    expect(analyzer.getEffortHoursForSecurity('MEDIUM')).toBe(8);
    expect(analyzer.getEffortHoursForSecurity('LOW')).toBe(4);
  });

  test('should generate recommendations based on analysis', () => {
    const recommendations = analyzer.generateRecommendations(mockLegacyAnalysis);
    expect(Array.isArray(recommendations)).toBe(true);
  });
});
