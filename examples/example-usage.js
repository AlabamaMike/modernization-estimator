/**
 * Example usage of the Technical Due Diligence Skills Suite
 */

import { runFullAssessment } from '../src/index.js';
import fs from 'fs/promises';

async function main() {
  console.log('Running Technical Due Diligence Assessment...\n');

  // Example 1: Run full assessment with default settings
  const assessment = await runFullAssessment('./path/to/repository', {
    profile: 'balanced',
    industry: 'saas-b2b',
    analysisDepth: 'standard'
  });

  // Save results
  await fs.writeFile(
    './assessment-results.json',
    JSON.stringify(assessment, null, 2)
  );

  // Display key metrics
  console.log('Assessment Complete!');
  console.log('='.repeat(60));
  console.log(`Investment Required: $${assessment.effort_estimation.investment.total.expected.toLocaleString()}`);
  console.log(`Timeline: ${assessment.effort_estimation.timeline.end_dates.expected}`);
  console.log(`ROI Payback: ${assessment.effort_estimation.roi.payback_months} months`);
  console.log(`Cloud Readiness: ${assessment.architecture_assessment.cloud_readiness.overall_score}/100`);
  console.log('='.repeat(60));
}

// Example 2: Run individual skills
async function runIndividualSkills() {
  const { LegacySystemAnalyzer } = await import('../src/index.js');

  const analyzer = new LegacySystemAnalyzer({
    analysisDepth: 'deep'
  });

  const analysis = await analyzer.analyze('./path/to/repository');
  console.log('Technical Debt:', analysis.technical_debt.total_hours, 'hours');
}

// Example 3: Custom configuration
async function runWithCustomConfig() {
  const { ModernizationEffortEstimator } = await import('../src/index.js');

  const estimator = new ModernizationEffortEstimator({
    profile: 'conservative',
    industry: 'financial-services',
    teamRates: {
      principal: 30000,
      senior: 22000,
      mid: 16000,
      junior: 11000
    }
  });

  // Estimate from pre-existing assessments
  const estimation = await estimator.estimate({
    legacyAnalysis: { /* ... */ },
    architectureAssessment: { /* ... */ },
    dependencyAnalysis: { /* ... */ },
    documentationAnalysis: { /* ... */ }
  });

  console.log('Estimation:', estimation.effort.adjusted_person_months, 'person-months');
}

// Run if called directly
if (process.argv[1] === new URL(import.meta.url).pathname) {
  main().catch(console.error);
}

export { main, runIndividualSkills, runWithCustomConfig };
