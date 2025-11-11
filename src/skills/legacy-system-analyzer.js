/**
 * Legacy System Analyzer Skill
 * Automated code base assessment and technical debt quantification
 * Version: 1.0.0
 */

import { scanRepository, detectLanguage, countLinesOfCode, readFileSafe } from '../utils/file-scanner.js';
import {
  calculateCyclomaticComplexity,
  calculateCognitiveComplexity,
  detectCodeSmells,
  detectSecurityIssues,
  calculateQualityScore
} from '../utils/code-metrics.js';
import { createLegacyAnalysisResult, RiskLevel } from '../types/schemas.js';

export class LegacySystemAnalyzer {
  constructor(options = {}) {
    this.options = {
      analysisDepth: options.analysisDepth || 'standard',
      excludePatterns: options.excludePatterns || [],
      includePatterns: options.includePatterns || [],
      customRules: options.customRules || {}
    };
  }

  /**
   * Main analysis method
   */
  async analyze(repositoryPath) {
    const startTime = Date.now();
    console.log('Starting legacy system analysis...');

    const result = createLegacyAnalysisResult();

    try {
      // Scan repository
      const files = await scanRepository(repositoryPath, {
        includePatterns: this.options.includePatterns,
        excludePatterns: [
          ...this.options.excludePatterns,
          '**/node_modules/**',
          '**/.git/**',
          '**/dist/**',
          '**/build/**',
          '**/vendor/**',
          '**/.next/**'
        ]
      });

      console.log(`Found ${files.length} files to analyze`);

      // Analyze languages
      const languageStats = await this.analyzeLanguages(files, repositoryPath);
      result.languages = languageStats.languages;
      result.summary.total_files = languageStats.totalFiles;
      result.summary.total_loc = languageStats.totalLoc;

      // Analyze complexity
      const complexityStats = await this.analyzeComplexity(files, repositoryPath);
      result.complexity = complexityStats;

      // Calculate technical debt
      const debtStats = await this.calculateTechnicalDebt(files, repositoryPath);
      result.technical_debt = debtStats;

      // Generate recommendations
      result.recommendations = this.generateRecommendations(result);

      // Calculate duration
      result.summary.analysis_duration_seconds = Math.round((Date.now() - startTime) / 1000);

      console.log('Analysis complete!');
      return result;

    } catch (err) {
      console.error('Error during analysis:', err);
      throw err;
    }
  }

  /**
   * Analyze programming languages in the codebase
   */
  async analyzeLanguages(files, repositoryPath) {
    const languageCounts = {};
    let totalLoc = 0;
    let totalFiles = 0;

    for (const file of files) {
      const language = detectLanguage(file.path);

      // Skip non-code files
      if (language === 'Unknown') continue;

      const locStats = await countLinesOfCode(file.path);

      if (!languageCounts[language]) {
        languageCounts[language] = {
          name: language,
          version: 'unknown',
          loc: 0,
          file_count: 0,
          percentage: 0
        };
      }

      languageCounts[language].loc += locStats.code;
      languageCounts[language].file_count += 1;
      totalLoc += locStats.code;
      totalFiles += 1;
    }

    // Calculate percentages
    const languages = Object.values(languageCounts).map(lang => ({
      ...lang,
      percentage: totalLoc > 0 ? parseFloat(((lang.loc / totalLoc) * 100).toFixed(2)) : 0
    }));

    // Sort by LOC descending
    languages.sort((a, b) => b.loc - a.loc);

    return {
      languages,
      totalLoc,
      totalFiles
    };
  }

  /**
   * Analyze code complexity
   */
  async analyzeComplexity(files, repositoryPath) {
    const complexities = [];
    const highComplexityFiles = [];

    for (const file of files) {
      const language = detectLanguage(file.path);

      // Only analyze code files
      const codeLanguages = ['JavaScript', 'TypeScript', 'Python', 'Java', 'C', 'C++', 'C#', 'Go', 'Rust', 'PHP', 'Ruby'];
      if (!codeLanguages.includes(language)) continue;

      try {
        const code = await readFileSafe(file.path);
        const cyclomaticComplexity = calculateCyclomaticComplexity(code);
        const cognitiveComplexity = calculateCognitiveComplexity(code);

        complexities.push(cyclomaticComplexity);

        // Track high complexity files
        if (cyclomaticComplexity > 10 || cognitiveComplexity > 15) {
          const riskLevel = this.getRiskLevelFromComplexity(cyclomaticComplexity);

          highComplexityFiles.push({
            path: file.relativePath,
            complexity: cyclomaticComplexity,
            cognitive_complexity: cognitiveComplexity,
            risk_level: riskLevel
          });
        }
      } catch (err) {
        // Skip files that can't be analyzed
        continue;
      }
    }

    if (complexities.length === 0) {
      return {
        average: 0,
        median: 0,
        p95: 0,
        high_complexity_files: []
      };
    }

    // Calculate statistics
    complexities.sort((a, b) => a - b);
    const average = complexities.reduce((a, b) => a + b, 0) / complexities.length;
    const median = complexities[Math.floor(complexities.length / 2)];
    const p95 = complexities[Math.floor(complexities.length * 0.95)];

    // Sort high complexity files by complexity
    highComplexityFiles.sort((a, b) => b.complexity - a.complexity);

    return {
      average: parseFloat(average.toFixed(2)),
      median,
      p95,
      high_complexity_files: highComplexityFiles.slice(0, 20) // Top 20
    };
  }

  /**
   * Calculate technical debt
   */
  async calculateTechnicalDebt(files, repositoryPath) {
    const debtCategories = {
      'Code Smells': { count: 0, hours: 0, examples: [] },
      'Security Issues': { count: 0, hours: 0, examples: [] },
      'Missing Tests': { count: 0, hours: 0, examples: [] },
      'Documentation Gaps': { count: 0, hours: 0, examples: [] },
      'Outdated Dependencies': { count: 0, hours: 0, examples: [] }
    };

    for (const file of files) {
      const language = detectLanguage(file.path);
      const codeLanguages = ['JavaScript', 'TypeScript', 'Python', 'Java', 'C', 'C++', 'C#', 'Go', 'Rust', 'PHP', 'Ruby'];

      if (!codeLanguages.includes(language)) continue;

      try {
        const code = await readFileSafe(file.path);

        // Detect code smells
        const smells = detectCodeSmells(code, file.relativePath);
        for (const smell of smells) {
          debtCategories['Code Smells'].count++;
          debtCategories['Code Smells'].hours += this.getEffortHoursForSmell(smell.type);

          if (debtCategories['Code Smells'].examples.length < 5) {
            debtCategories['Code Smells'].examples.push(
              `${smell.type} in ${file.relativePath}: ${smell.message}`
            );
          }
        }

        // Detect security issues
        const securityIssues = detectSecurityIssues(code, file.relativePath);
        for (const issue of securityIssues) {
          debtCategories['Security Issues'].count++;
          debtCategories['Security Issues'].hours += this.getEffortHoursForSecurity(issue.severity);

          if (debtCategories['Security Issues'].examples.length < 5) {
            debtCategories['Security Issues'].examples.push(
              `${issue.type} in ${file.relativePath}: ${issue.message}`
            );
          }
        }

        // Check for missing tests (simple heuristic)
        if (!file.relativePath.includes('test') && !file.relativePath.includes('spec')) {
          const hasTest = files.some(f =>
            f.relativePath.includes(file.relativePath.replace(/\.[^/.]+$/, '')) &&
            (f.relativePath.includes('test') || f.relativePath.includes('spec'))
          );

          if (!hasTest) {
            debtCategories['Missing Tests'].count++;
            debtCategories['Missing Tests'].hours += 1;
          }
        }

        // Check documentation
        const locStats = await countLinesOfCode(file.path);
        const commentRatio = locStats.code > 0 ? locStats.comments / locStats.code : 0;

        if (commentRatio < 0.1 && locStats.code > 50) {
          debtCategories['Documentation Gaps'].count++;
          debtCategories['Documentation Gaps'].hours += 2;
        }

      } catch (err) {
        continue;
      }
    }

    // Convert to array format
    const byCategory = Object.entries(debtCategories).map(([category, data]) => ({
      category,
      count: data.count,
      hours: data.hours,
      examples: data.examples
    }));

    const totalHours = byCategory.reduce((sum, cat) => sum + cat.hours, 0);
    const totalFiles = files.filter(f => {
      const lang = detectLanguage(f.path);
      return ['JavaScript', 'TypeScript', 'Python', 'Java', 'C', 'C++', 'C#', 'Go', 'Rust', 'PHP', 'Ruby'].includes(lang);
    }).length;

    const debtRatio = totalFiles > 0 ? parseFloat((totalHours / totalFiles).toFixed(2)) : 0;

    return {
      total_hours: totalHours,
      debt_ratio: debtRatio,
      by_category: byCategory
    };
  }

  /**
   * Generate recommendations based on analysis
   */
  generateRecommendations(analysis) {
    const recommendations = [];

    // High complexity files
    if (analysis.complexity.high_complexity_files.length > 0) {
      const criticalFiles = analysis.complexity.high_complexity_files.filter(f => f.risk_level === RiskLevel.CRITICAL);

      if (criticalFiles.length > 0) {
        recommendations.push({
          priority: 'CRITICAL',
          description: `Refactor ${criticalFiles.length} highly complex files to improve maintainability`,
          effort_hours: criticalFiles.length * 8,
          risk_reduction: 0.3
        });
      }
    }

    // Security issues
    const securityCategory = analysis.technical_debt.by_category.find(c => c.category === 'Security Issues');
    if (securityCategory && securityCategory.count > 0) {
      recommendations.push({
        priority: 'CRITICAL',
        description: `Address ${securityCategory.count} security vulnerabilities`,
        effort_hours: securityCategory.hours,
        risk_reduction: 0.5
      });
    }

    // Missing tests
    const testCategory = analysis.technical_debt.by_category.find(c => c.category === 'Missing Tests');
    if (testCategory && testCategory.count > 10) {
      recommendations.push({
        priority: 'HIGH',
        description: `Implement tests for ${testCategory.count} untested files`,
        effort_hours: testCategory.hours,
        risk_reduction: 0.25
      });
    }

    // Documentation
    const docCategory = analysis.technical_debt.by_category.find(c => c.category === 'Documentation Gaps');
    if (docCategory && docCategory.count > 20) {
      recommendations.push({
        priority: 'MEDIUM',
        description: `Improve documentation for ${docCategory.count} poorly documented files`,
        effort_hours: docCategory.hours,
        risk_reduction: 0.15
      });
    }

    // Sort by priority
    const priorityOrder = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
    recommendations.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);

    return recommendations;
  }

  /**
   * Get risk level from complexity score
   */
  getRiskLevelFromComplexity(complexity) {
    if (complexity >= 20) return RiskLevel.CRITICAL;
    if (complexity >= 15) return RiskLevel.HIGH;
    if (complexity >= 10) return RiskLevel.MEDIUM;
    return RiskLevel.LOW;
  }

  /**
   * Get effort hours for fixing code smells
   */
  getEffortHoursForSmell(smellType) {
    const effortMap = {
      'LongMethod': 4,
      'DeepNesting': 6,
      'MagicNumbers': 2,
      'TechnicalDebt': 3,
      'DuplicatedCode': 8
    };

    return effortMap[smellType] || 4;
  }

  /**
   * Get effort hours for fixing security issues
   */
  getEffortHoursForSecurity(severity) {
    const effortMap = {
      'CRITICAL': 40,
      'HIGH': 16,
      'MEDIUM': 8,
      'LOW': 4
    };

    return effortMap[severity] || 8;
  }
}

export default LegacySystemAnalyzer;
