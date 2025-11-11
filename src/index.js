/**
 * Technical Due Diligence Skills Suite
 * Main entry point for programmatic usage
 * Version: 1.0.0
 */

export { LegacySystemAnalyzer } from './skills/legacy-system-analyzer.js';
export { ArchitectureModernizationAssessor } from './skills/architecture-modernization-assessor.js';
export { DependencyRiskMapper } from './skills/dependency-risk-mapper.js';
export { DocumentationGapAnalyzer } from './skills/documentation-gap-analyzer.js';
export { ModernizationEffortEstimator } from './skills/modernization-effort-estimator.js';

export * from './types/schemas.js';
export * from './utils/file-scanner.js';
export * from './utils/code-metrics.js';

/**
 * Run full assessment programmatically
 */
export async function runFullAssessment(repositoryPath, options = {}) {
  const { LegacySystemAnalyzer } = await import('./skills/legacy-system-analyzer.js');
  const { ArchitectureModernizationAssessor } = await import('./skills/architecture-modernization-assessor.js');
  const { DependencyRiskMapper } = await import('./skills/dependency-risk-mapper.js');
  const { DocumentationGapAnalyzer } = await import('./skills/documentation-gap-analyzer.js');
  const { ModernizationEffortEstimator } = await import('./skills/modernization-effort-estimator.js');

  const config = {
    profile: options.profile || 'balanced',
    industry: options.industry || 'saas-b2b',
    analysisDepth: options.analysisDepth || 'standard'
  };

  // Run all analyses
  const legacyAnalyzer = new LegacySystemAnalyzer({
    analysisDepth: config.analysisDepth
  });
  const legacyAnalysis = await legacyAnalyzer.analyze(repositoryPath);

  const architectureAssessor = new ArchitectureModernizationAssessor();
  const architectureAssessment = await architectureAssessor.assess(repositoryPath, legacyAnalysis);

  const dependencyMapper = new DependencyRiskMapper();
  const dependencyAnalysis = await dependencyMapper.analyze(repositoryPath);

  const documentationAnalyzer = new DocumentationGapAnalyzer();
  const documentationAnalysis = await documentationAnalyzer.analyze(repositoryPath);

  const effortEstimator = new ModernizationEffortEstimator({
    profile: config.profile,
    industry: config.industry
  });
  const effortEstimation = await effortEstimator.estimate({
    legacyAnalysis,
    architectureAssessment,
    dependencyAnalysis,
    documentationAnalysis
  });

  return {
    metadata: {
      repository: repositoryPath,
      timestamp: new Date().toISOString(),
      version: '1.0.0',
      profile: config.profile,
      industry: config.industry
    },
    legacy_analysis: legacyAnalysis,
    architecture_assessment: architectureAssessment,
    dependency_analysis: dependencyAnalysis,
    documentation_analysis: documentationAnalysis,
    effort_estimation: effortEstimation
  };
}

export default {
  LegacySystemAnalyzer,
  ArchitectureModernizationAssessor,
  DependencyRiskMapper,
  DocumentationGapAnalyzer,
  ModernizationEffortEstimator,
  runFullAssessment
};
