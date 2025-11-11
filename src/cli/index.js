#!/usr/bin/env node

/**
 * CLI Interface for Technical Due Diligence Skills Suite
 */

import { Command } from 'commander';
import { LegacySystemAnalyzer } from '../skills/legacy-system-analyzer.js';
import { ArchitectureModernizationAssessor } from '../skills/architecture-modernization-assessor.js';
import { DependencyRiskMapper } from '../skills/dependency-risk-mapper.js';
import { DocumentationGapAnalyzer } from '../skills/documentation-gap-analyzer.js';
import { ModernizationEffortEstimator } from '../skills/modernization-effort-estimator.js';
import { validateRepository } from '../utils/file-scanner.js';
import fs from 'fs/promises';
import path from 'path';

const program = new Command();

program
  .name('claude-dd')
  .description('Technical Due Diligence Skills Suite for Legacy System Modernization')
  .version('1.0.0');

/**
 * Full assessment command
 */
program
  .command('assess')
  .description('Run full assessment on a repository')
  .argument('<repository>', 'Path to repository')
  .option('-d, --depth <depth>', 'Analysis depth (shallow, standard, deep)', 'standard')
  .option('-o, --output <path>', 'Output directory for reports', './reports')
  .option('-f, --format <format>', 'Output format (json, all)', 'json')
  .option('-p, --profile <profile>', 'Estimation profile (conservative, balanced, aggressive)', 'balanced')
  .option('-i, --industry <industry>', 'Industry sector for benchmarking', 'saas-b2b')
  .action(async (repository, options) => {
    try {
      console.log('='.repeat(80));
      console.log('Technical Due Diligence Assessment');
      console.log('='.repeat(80));
      console.log(`Repository: ${repository}`);
      console.log(`Analysis Depth: ${options.depth}`);
      console.log(`Profile: ${options.profile}`);
      console.log('='.repeat(80));
      console.log('');

      // Validate repository
      await validateRepository(repository);

      // Run all analyses
      console.log('[1/5] Running Legacy System Analysis...');
      const legacyAnalyzer = new LegacySystemAnalyzer({
        analysisDepth: options.depth
      });
      const legacyAnalysis = await legacyAnalyzer.analyze(repository);
      console.log('✓ Legacy System Analysis complete\n');

      console.log('[2/5] Running Architecture Assessment...');
      const architectureAssessor = new ArchitectureModernizationAssessor();
      const architectureAssessment = await architectureAssessor.assess(repository, legacyAnalysis);
      console.log('✓ Architecture Assessment complete\n');

      console.log('[3/5] Running Dependency Analysis...');
      const dependencyMapper = new DependencyRiskMapper();
      const dependencyAnalysis = await dependencyMapper.analyze(repository);
      console.log('✓ Dependency Analysis complete\n');

      console.log('[4/5] Running Documentation Analysis...');
      const documentationAnalyzer = new DocumentationGapAnalyzer();
      const documentationAnalysis = await documentationAnalyzer.analyze(repository);
      console.log('✓ Documentation Analysis complete\n');

      console.log('[5/5] Calculating Effort Estimation...');
      const effortEstimator = new ModernizationEffortEstimator({
        profile: options.profile,
        industry: options.industry
      });
      const effortEstimation = await effortEstimator.estimate({
        legacyAnalysis,
        architectureAssessment,
        dependencyAnalysis,
        documentationAnalysis
      });
      console.log('✓ Effort Estimation complete\n');

      // Compile full assessment
      const assessment = {
        metadata: {
          repository: path.basename(repository),
          timestamp: new Date().toISOString(),
          version: '1.0.0',
          profile: options.profile,
          industry: options.industry
        },
        legacy_analysis: legacyAnalysis,
        architecture_assessment: architectureAssessment,
        dependency_analysis: dependencyAnalysis,
        documentation_analysis: documentationAnalysis,
        effort_estimation: effortEstimation
      };

      // Save results
      await saveAssessment(assessment, options.output, options.format);

      // Display summary
      displaySummary(assessment);

    } catch (err) {
      console.error('Error during assessment:', err.message);
      process.exit(1);
    }
  });

/**
 * Individual analysis commands
 */
program
  .command('analyze')
  .description('Run individual analysis')
  .argument('<type>', 'Analysis type (code, architecture, dependencies, documentation)')
  .argument('<repository>', 'Path to repository')
  .option('-o, --output <path>', 'Output file', './analysis.json')
  .action(async (type, repository, options) => {
    try {
      await validateRepository(repository);

      let result;

      switch (type) {
        case 'code':
        case 'legacy':
          const legacyAnalyzer = new LegacySystemAnalyzer();
          result = await legacyAnalyzer.analyze(repository);
          break;

        case 'architecture':
        case 'arch':
          const architectureAssessor = new ArchitectureModernizationAssessor();
          result = await architectureAssessor.assess(repository);
          break;

        case 'dependencies':
        case 'deps':
          const dependencyMapper = new DependencyRiskMapper();
          result = await dependencyMapper.analyze(repository);
          break;

        case 'documentation':
        case 'docs':
          const documentationAnalyzer = new DocumentationGapAnalyzer();
          result = await documentationAnalyzer.analyze(repository);
          break;

        default:
          console.error(`Unknown analysis type: ${type}`);
          process.exit(1);
      }

      // Save result
      await fs.mkdir(path.dirname(options.output), { recursive: true });
      await fs.writeFile(options.output, JSON.stringify(result, null, 2));

      console.log(`\n✓ Analysis complete. Results saved to ${options.output}`);

    } catch (err) {
      console.error('Error during analysis:', err.message);
      process.exit(1);
    }
  });

/**
 * Estimation command
 */
program
  .command('estimate')
  .description('Calculate effort estimation from existing assessments')
  .option('--from <path>', 'Path to assessment JSON file', './reports/assessment.json')
  .option('-p, --profile <profile>', 'Estimation profile', 'balanced')
  .option('-i, --industry <industry>', 'Industry sector', 'saas-b2b')
  .option('-o, --output <path>', 'Output file', './estimation.json')
  .action(async (options) => {
    try {
      // Load assessment
      const assessmentData = await fs.readFile(options.from, 'utf-8');
      const assessment = JSON.parse(assessmentData);

      const effortEstimator = new ModernizationEffortEstimator({
        profile: options.profile,
        industry: options.industry
      });

      const estimation = await effortEstimator.estimate({
        legacyAnalysis: assessment.legacy_analysis,
        architectureAssessment: assessment.architecture_assessment,
        dependencyAnalysis: assessment.dependency_analysis,
        documentationAnalysis: assessment.documentation_analysis
      });

      // Save result
      await fs.mkdir(path.dirname(options.output), { recursive: true });
      await fs.writeFile(options.output, JSON.stringify(estimation, null, 2));

      console.log(`\n✓ Estimation complete. Results saved to ${options.output}`);

      // Display summary
      console.log('\n' + '='.repeat(80));
      console.log('Effort Estimation Summary');
      console.log('='.repeat(80));
      console.log(`Estimated Effort: ${estimation.effort.adjusted_person_months} person-months`);
      console.log(`Timeline: ${estimation.timeline.end_dates.expected}`);
      console.log(`Investment: $${estimation.investment.total.expected.toLocaleString()}`);
      console.log(`ROI Payback: ${estimation.roi.payback_months} months`);
      console.log('='.repeat(80));

    } catch (err) {
      console.error('Error during estimation:', err.message);
      process.exit(1);
    }
  });

/**
 * Report generation command
 */
program
  .command('report')
  .description('Generate report from assessment')
  .argument('<type>', 'Report type (executive, technical, risks, roadmap)')
  .option('--from <path>', 'Path to assessment JSON file', './reports/assessment.json')
  .option('-o, --output <path>', 'Output file')
  .action(async (type, options) => {
    try {
      // Load assessment
      const assessmentData = await fs.readFile(options.from, 'utf-8');
      const assessment = JSON.parse(assessmentData);

      let report;

      switch (type) {
        case 'executive':
          report = generateExecutiveReport(assessment);
          break;
        case 'technical':
          report = generateTechnicalReport(assessment);
          break;
        case 'risks':
          report = generateRiskReport(assessment);
          break;
        case 'roadmap':
          report = generateRoadmapReport(assessment);
          break;
        default:
          console.error(`Unknown report type: ${type}`);
          process.exit(1);
      }

      const outputPath = options.output || `./reports/${type}-report.md`;
      await fs.mkdir(path.dirname(outputPath), { recursive: true });
      await fs.writeFile(outputPath, report);

      console.log(`✓ Report generated: ${outputPath}`);

    } catch (err) {
      console.error('Error generating report:', err.message);
      process.exit(1);
    }
  });

/**
 * Helper function to save assessment
 */
async function saveAssessment(assessment, outputDir, format) {
  await fs.mkdir(outputDir, { recursive: true });

  // Always save JSON
  const jsonPath = path.join(outputDir, 'assessment.json');
  await fs.writeFile(jsonPath, JSON.stringify(assessment, null, 2));
  console.log(`✓ Assessment saved to ${jsonPath}`);

  if (format === 'all') {
    // Generate markdown report
    const mdPath = path.join(outputDir, 'assessment-report.md');
    const mdReport = generateFullMarkdownReport(assessment);
    await fs.writeFile(mdPath, mdReport);
    console.log(`✓ Markdown report saved to ${mdPath}`);
  }
}

/**
 * Display summary to console
 */
function displaySummary(assessment) {
  console.log('\n' + '='.repeat(80));
  console.log('ASSESSMENT SUMMARY');
  console.log('='.repeat(80));

  // Legacy Analysis
  console.log('\n📊 Legacy System Analysis');
  console.log(`   Total LOC: ${assessment.legacy_analysis.summary.total_loc.toLocaleString()}`);
  console.log(`   Files: ${assessment.legacy_analysis.summary.total_files}`);
  console.log(`   Technical Debt: ${assessment.legacy_analysis.technical_debt.total_hours} hours`);
  console.log(`   High Complexity Files: ${assessment.legacy_analysis.complexity.high_complexity_files.length}`);

  // Architecture
  console.log('\n🏗️  Architecture Assessment');
  console.log(`   Current Style: ${assessment.architecture_assessment.current_architecture.style}`);
  console.log(`   Cloud Readiness: ${assessment.architecture_assessment.cloud_readiness.overall_score}/100`);
  console.log(`   Target Style: ${assessment.architecture_assessment.proposed_architecture.target_style}`);

  // Dependencies
  console.log('\n📦 Dependency Analysis');
  console.log(`   Total Dependencies: ${assessment.dependency_analysis.dependencies.total}`);
  console.log(`   Vulnerabilities: ${assessment.dependency_analysis.vulnerabilities.length}`);
  console.log(`   License Issues: ${assessment.dependency_analysis.licenses.issues.length}`);

  // Documentation
  console.log('\n📝 Documentation Analysis');
  console.log(`   Coverage: ${assessment.documentation_analysis.coverage.overall_percentage}%`);
  console.log(`   Bus Factor: ${assessment.documentation_analysis.tribal_knowledge.bus_factor}`);
  console.log(`   Risk Level: ${assessment.documentation_analysis.tribal_knowledge.risk_level}`);

  // Effort Estimation
  console.log('\n💰 Effort Estimation');
  console.log(`   Estimated Effort: ${assessment.effort_estimation.effort.adjusted_person_months} person-months`);
  console.log(`   Confidence (P50): ${assessment.effort_estimation.effort.confidence_intervals.p50} person-months`);
  console.log(`   Timeline: ${assessment.effort_estimation.timeline.end_dates.expected}`);
  console.log(`   Investment: $${assessment.effort_estimation.investment.total.expected.toLocaleString()}`);
  console.log(`   ROI Payback: ${assessment.effort_estimation.roi.payback_months} months`);
  console.log(`   Team Size: ${assessment.effort_estimation.resources.team_size.average} (avg), ${assessment.effort_estimation.resources.team_size.peak} (peak)`);

  console.log('\n' + '='.repeat(80));
}

/**
 * Generate full markdown report
 */
function generateFullMarkdownReport(assessment) {
  return `# Technical Due Diligence Assessment Report

**Repository:** ${assessment.metadata.repository}
**Date:** ${new Date(assessment.metadata.timestamp).toLocaleString()}
**Profile:** ${assessment.metadata.profile}
**Industry:** ${assessment.metadata.industry}

---

## Executive Summary

### Key Metrics

| Metric | Value |
|--------|-------|
| **Total Investment** | $${assessment.effort_estimation.investment.total.expected.toLocaleString()} |
| **Timeline** | ${assessment.effort_estimation.timeline.end_dates.expected} |
| **Effort** | ${assessment.effort_estimation.effort.adjusted_person_months} person-months |
| **ROI Payback** | ${assessment.effort_estimation.roi.payback_months} months |
| **Cloud Readiness** | ${assessment.architecture_assessment.cloud_readiness.overall_score}/100 |

### Recommendations

${assessment.legacy_analysis.recommendations.slice(0, 5).map(r =>
  `- **${r.priority}**: ${r.description} (${r.effort_hours} hours)`
).join('\n')}

---

## Technical Analysis

### Code Base Overview

- **Total Lines of Code:** ${assessment.legacy_analysis.summary.total_loc.toLocaleString()}
- **Total Files:** ${assessment.legacy_analysis.summary.total_files}
- **Languages:** ${assessment.legacy_analysis.languages.map(l => `${l.name} (${l.percentage}%)`).join(', ')}

### Technical Debt

- **Total Hours:** ${assessment.legacy_analysis.technical_debt.total_hours}
- **Debt Ratio:** ${assessment.legacy_analysis.technical_debt.debt_ratio}

${assessment.legacy_analysis.technical_debt.by_category.map(cat =>
  `#### ${cat.category}
- Count: ${cat.count}
- Effort: ${cat.hours} hours`
).join('\n\n')}

---

## Architecture Assessment

**Current Architecture:** ${assessment.architecture_assessment.current_architecture.style}
**Proposed Target:** ${assessment.architecture_assessment.proposed_architecture.target_style}
**Cloud Readiness Score:** ${assessment.architecture_assessment.cloud_readiness.overall_score}/100

### 12-Factor Compliance

${assessment.architecture_assessment.cloud_readiness.twelve_factor_compliance.map(factor =>
  `- **${factor.factor}**: ${factor.compliant ? '✅' : '❌'} ${factor.gap ? `(${factor.gap})` : ''}`
).join('\n')}

---

## Dependencies & Security

- **Total Dependencies:** ${assessment.dependency_analysis.dependencies.total}
- **Direct:** ${assessment.dependency_analysis.dependencies.direct}
- **Vulnerabilities:** ${assessment.dependency_analysis.vulnerabilities.length}
- **Critical Vulnerabilities:** ${assessment.dependency_analysis.vulnerabilities.filter(v => v.vulnerability.cvss >= 9.0).length}

---

## Documentation

- **Overall Coverage:** ${assessment.documentation_analysis.coverage.overall_percentage}%
- **Bus Factor:** ${assessment.documentation_analysis.tribal_knowledge.bus_factor}
- **Risk Level:** ${assessment.documentation_analysis.tribal_knowledge.risk_level}

---

## Investment & ROI

### Total Investment

| Category | Amount |
|----------|--------|
| Development | $${assessment.effort_estimation.investment.development_cost.toLocaleString()} |
| Infrastructure | $${assessment.effort_estimation.investment.infrastructure_cost.toLocaleString()} |
| Licensing | $${assessment.effort_estimation.investment.licensing_cost.toLocaleString()} |
| Training | $${assessment.effort_estimation.investment.training_cost.toLocaleString()} |
| **Total** | **$${assessment.effort_estimation.investment.total.expected.toLocaleString()}** |

### Return on Investment

- **Payback Period:** ${assessment.effort_estimation.roi.payback_months} months
- **IRR:** ${assessment.effort_estimation.roi.irr}%
- **NPV:** $${assessment.effort_estimation.roi.npv.toLocaleString()}

---

## Risks

${assessment.effort_estimation.risks.map(risk =>
  `### ${risk.description}
- **Probability:** ${(risk.probability * 100).toFixed(0)}%
- **Impact:** ${risk.impact_months} months, $${risk.impact_cost.toLocaleString()}
- **Mitigation:** ${risk.mitigation}
- **Owner:** ${risk.owner}`
).join('\n\n')}

---

## Project Timeline

**Start Date:** ${assessment.effort_estimation.timeline.start_date}
**Expected End:** ${assessment.effort_estimation.timeline.end_dates.expected}
**Optimistic End:** ${assessment.effort_estimation.timeline.end_dates.optimistic}
**Pessimistic End:** ${assessment.effort_estimation.timeline.end_dates.pessimistic}

### Phases

${assessment.effort_estimation.timeline.phases.map(phase =>
  `#### Phase ${phase.phase}: ${phase.name}
- **Duration:** ${phase.duration_weeks} weeks
- **Start:** Week ${phase.start_week}
- **Deliverables:** ${phase.deliverables.join(', ')}`
).join('\n\n')}

---

*Report generated by Technical Due Diligence Skills Suite v1.0.0*
`;
}

/**
 * Generate executive report
 */
function generateExecutiveReport(assessment) {
  return `# Executive Summary

## Investment Thesis

The modernization of this system requires an estimated **$${assessment.effort_estimation.investment.total.expected.toLocaleString()}** investment over **${Math.ceil(assessment.effort_estimation.effort.adjusted_person_months)} person-months**, with an expected completion date of **${assessment.effort_estimation.timeline.end_dates.expected}**.

## Bottom Line Metrics

- **Total Investment:** $${assessment.effort_estimation.investment.total.expected.toLocaleString()}
- **Timeline:** ${assessment.effort_estimation.timeline.end_dates.expected}
- **ROI Payback:** ${assessment.effort_estimation.roi.payback_months} months
- **IRR:** ${assessment.effort_estimation.roi.irr}%
- **Team Size:** ${assessment.effort_estimation.resources.team_size.average} average

## Critical Risks

${assessment.effort_estimation.risks.slice(0, 3).map((risk, i) =>
  `${i + 1}. **${risk.description}** (${(risk.probability * 100).toFixed(0)}% probability, $${risk.impact_cost.toLocaleString()} impact)`
).join('\n')}

## Recommendations

${assessment.legacy_analysis.recommendations.slice(0, 5).map((rec, i) =>
  `${i + 1}. **[${rec.priority}]** ${rec.description}`
).join('\n')}

## Next Steps

1. Review and approve modernization approach
2. Secure budget and resources
3. Assemble project team
4. Begin Phase 1: Discovery & Planning
`;
}

function generateTechnicalReport(assessment) {
  return generateFullMarkdownReport(assessment);
}

function generateRiskReport(assessment) {
  return `# Risk Analysis Report

${assessment.effort_estimation.risks.map((risk, i) =>
  `## Risk ${i + 1}: ${risk.description}

- **Probability:** ${(risk.probability * 100).toFixed(0)}%
- **Impact:** ${risk.impact_months} months delay, $${risk.impact_cost.toLocaleString()}
- **Mitigation Strategy:** ${risk.mitigation}
- **Risk Owner:** ${risk.owner}

---
`).join('\n')}
`;
}

function generateRoadmapReport(assessment) {
  return `# Modernization Roadmap

${assessment.effort_estimation.timeline.phases.map(phase =>
  `## Phase ${phase.phase}: ${phase.name}

**Duration:** ${phase.duration_weeks} weeks
**Start:** Week ${phase.start_week}

### Deliverables
${phase.deliverables.map(d => `- ${d}`).join('\n')}

---
`).join('\n')}
`;
}

program.parse();
