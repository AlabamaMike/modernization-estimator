/**
 * Documentation Gap Analyzer Skill
 * Assess documentation completeness and quality
 * Version: 1.0.0
 */

import { scanRepository, detectLanguage, countLinesOfCode, readFileSafe } from '../utils/file-scanner.js';
import { createDocumentationAnalysis, RiskLevel } from '../types/schemas.js';
import path from 'path';

export class DocumentationGapAnalyzer {
  constructor(options = {}) {
    this.options = options;
  }

  /**
   * Main analysis method
   */
  async analyze(repositoryPath) {
    console.log('Starting documentation analysis...');

    const result = createDocumentationAnalysis();

    try {
      // Scan repository
      const files = await scanRepository(repositoryPath, {
        excludePatterns: ['**/node_modules/**', '**/.git/**', '**/dist/**', '**/build/**']
      });

      // Analyze code comments
      result.coverage.code_comments = await this.analyzeCodeComments(files, repositoryPath);

      // Analyze API documentation
      result.coverage.api_documentation = await this.analyzeAPIDocumentation(files, repositoryPath);

      // Check project documentation
      result.coverage.project_docs = await this.checkProjectDocs(files);

      // Calculate overall coverage
      result.coverage.overall_percentage = this.calculateOverallCoverage(result.coverage);

      // Analyze quality
      result.quality = await this.analyzeQuality(files, repositoryPath);

      // Assess tribal knowledge risk
      result.tribal_knowledge = await this.assessTribalKnowledge(result, files);

      // Generate remediation plan
      result.remediation = this.generateRemediationPlan(result);

      console.log('Documentation analysis complete!');
      return result;

    } catch (err) {
      console.error('Error during documentation analysis:', err);
      throw err;
    }
  }

  /**
   * Analyze code comments
   */
  async analyzeCodeComments(files, repositoryPath) {
    let totalCode = 0;
    let totalComments = 0;
    let filesWithoutComments = 0;

    const codeFiles = files.filter(f => {
      const lang = detectLanguage(f.path);
      return ['JavaScript', 'TypeScript', 'Python', 'Java', 'C', 'C++', 'C#', 'Go', 'Rust', 'PHP', 'Ruby'].includes(lang);
    });

    for (const file of codeFiles) {
      try {
        const locStats = await countLinesOfCode(file.path);

        totalCode += locStats.code;
        totalComments += locStats.comments;

        if (locStats.comments === 0 && locStats.code > 10) {
          filesWithoutComments++;
        }
      } catch (err) {
        continue;
      }
    }

    const ratio = totalCode > 0 ? parseFloat((totalComments / totalCode).toFixed(3)) : 0;

    return {
      ratio,
      files_without_comments: filesWithoutComments
    };
  }

  /**
   * Analyze API documentation
   */
  async analyzeAPIDocumentation(files, repositoryPath) {
    const apiFiles = files.filter(f =>
      f.relativePath.includes('api') ||
      f.relativePath.includes('route') ||
      f.relativePath.includes('controller') ||
      f.relativePath.includes('endpoint')
    );

    let totalEndpoints = 0;
    let documentedEndpoints = 0;
    const missingDocs = [];

    for (const file of apiFiles) {
      try {
        const code = await readFileSafe(file.path);

        // Detect API endpoints (simple patterns)
        const endpointPatterns = [
          /\.(get|post|put|delete|patch)\s*\(/g,
          /@(Get|Post|Put|Delete|Patch)Mapping/g,
          /router\.(get|post|put|delete|patch)/g,
          /app\.(get|post|put|delete|patch)/g
        ];

        for (const pattern of endpointPatterns) {
          const matches = code.match(pattern);
          if (matches) {
            totalEndpoints += matches.length;

            // Check if documented (look for comments or docstrings nearby)
            for (const match of matches) {
              const index = code.indexOf(match);
              const before = code.substring(Math.max(0, index - 200), index);

              // Look for JSDoc, Python docstrings, Javadoc
              if (
                before.includes('/**') ||
                before.includes('"""') ||
                before.includes("'''") ||
                before.includes('///') ||
                before.includes('@api')
              ) {
                documentedEndpoints++;
              } else {
                if (missingDocs.length < 10) {
                  missingDocs.push(file.relativePath);
                }
              }
            }
          }
        }
      } catch (err) {
        continue;
      }
    }

    return {
      documented: documentedEndpoints,
      total: totalEndpoints,
      missing: [...new Set(missingDocs)]
    };
  }

  /**
   * Check for essential project documentation
   */
  async checkProjectDocs(files) {
    const docs = {
      readme: false,
      contributing: false,
      architecture: false,
      setup: false
    };

    const fileNames = files.map(f => f.relativePath.toLowerCase());

    // Check for README
    docs.readme = fileNames.some(name =>
      name === 'readme.md' ||
      name === 'readme.txt' ||
      name === 'readme.rst'
    );

    // Check for CONTRIBUTING
    docs.contributing = fileNames.some(name =>
      name.includes('contributing') ||
      name.includes('contribute')
    );

    // Check for architecture docs
    docs.architecture = fileNames.some(name =>
      name.includes('architecture') ||
      name.includes('design') ||
      name.includes('adr') ||
      name.includes('docs/architecture') ||
      name.includes('docs/design')
    );

    // Check for setup/installation docs
    docs.setup = fileNames.some(name =>
      name.includes('setup') ||
      name.includes('install') ||
      name.includes('getting-started') ||
      name.includes('quickstart')
    );

    return docs;
  }

  /**
   * Calculate overall documentation coverage
   */
  calculateOverallCoverage(coverage) {
    let score = 0;
    let maxScore = 0;

    // Code comments (40 points)
    maxScore += 40;
    score += Math.min(40, coverage.code_comments.ratio * 200); // 0.2 ratio = 40 points

    // API documentation (30 points)
    maxScore += 30;
    if (coverage.api_documentation.total > 0) {
      score += (coverage.api_documentation.documented / coverage.api_documentation.total) * 30;
    } else {
      score += 30; // No APIs = full points
    }

    // Project docs (30 points, 7.5 per doc)
    maxScore += 30;
    score += coverage.project_docs.readme ? 10 : 0;
    score += coverage.project_docs.contributing ? 5 : 0;
    score += coverage.project_docs.architecture ? 10 : 0;
    score += coverage.project_docs.setup ? 5 : 0;

    return parseFloat(((score / maxScore) * 100).toFixed(2));
  }

  /**
   * Analyze documentation quality
   */
  async analyzeQuality(files, repositoryPath) {
    const docFiles = files.filter(f =>
      f.relativePath.endsWith('.md') ||
      f.relativePath.endsWith('.rst') ||
      f.relativePath.endsWith('.txt')
    );

    let totalAge = 0;
    let docCount = 0;
    let totalReadability = 0;
    let totalCompleteness = 0;

    for (const file of docFiles) {
      try {
        // Calculate age
        const now = new Date();
        const age = Math.floor((now - file.modified) / (1000 * 60 * 60 * 24));
        totalAge += age;
        docCount++;

        // Analyze content
        const content = await readFileSafe(file.path);

        // Readability score (simplified)
        const readability = this.calculateReadabilityScore(content);
        totalReadability += readability;

        // Completeness score
        const completeness = this.calculateCompletenessScore(content);
        totalCompleteness += completeness;

      } catch (err) {
        continue;
      }
    }

    return {
      average_age_days: docCount > 0 ? Math.round(totalAge / docCount) : 0,
      readability_score: docCount > 0 ? parseFloat((totalReadability / docCount).toFixed(2)) : 0,
      completeness_score: docCount > 0 ? parseFloat((totalCompleteness / docCount).toFixed(2)) : 0
    };
  }

  /**
   * Calculate readability score (simplified Flesch-Kincaid)
   */
  calculateReadabilityScore(content) {
    const sentences = content.split(/[.!?]+/).length;
    const words = content.split(/\s+/).length;
    const syllables = words * 1.5; // Rough estimate

    if (sentences === 0 || words === 0) return 50;

    // Simplified Flesch Reading Ease
    const score = 206.835 - 1.015 * (words / sentences) - 84.6 * (syllables / words);

    return Math.max(0, Math.min(100, score));
  }

  /**
   * Calculate completeness score
   */
  calculateCompletenessScore(content) {
    let score = 0;

    // Has headers
    if (/^#+\s+/m.test(content)) score += 20;

    // Has code examples
    if (/```/.test(content) || /    \w+/.test(content)) score += 20;

    // Has links
    if (/\[.*\]\(.*\)/.test(content) || /https?:\/\//.test(content)) score += 15;

    // Has lists
    if (/^[-*+]\s+/m.test(content) || /^\d+\.\s+/m.test(content)) score += 15;

    // Has images/diagrams
    if (/!\[.*\]\(.*\)/.test(content)) score += 10;

    // Sufficient length
    if (content.length > 500) score += 20;

    return Math.min(100, score);
  }

  /**
   * Assess tribal knowledge risk
   */
  async assessTribalKnowledge(result, files) {
    const tribal = {
      risk_level: RiskLevel.MEDIUM,
      bus_factor: 0,
      critical_undocumented: []
    };

    // Estimate bus factor based on documentation coverage
    if (result.coverage.overall_percentage > 80) {
      tribal.bus_factor = 5;
      tribal.risk_level = RiskLevel.LOW;
    } else if (result.coverage.overall_percentage > 60) {
      tribal.bus_factor = 3;
      tribal.risk_level = RiskLevel.MEDIUM;
    } else if (result.coverage.overall_percentage > 40) {
      tribal.bus_factor = 2;
      tribal.risk_level = RiskLevel.HIGH;
    } else {
      tribal.bus_factor = 1;
      tribal.risk_level = RiskLevel.CRITICAL;
    }

    // Identify critical undocumented components
    const criticalPatterns = ['auth', 'security', 'payment', 'transaction', 'core', 'engine', 'service'];

    for (const pattern of criticalPatterns) {
      const criticalFiles = files.filter(f => f.relativePath.toLowerCase().includes(pattern));

      if (criticalFiles.length > 0) {
        // Check if these have documentation
        const hasDoc = files.some(f =>
          f.relativePath.toLowerCase().includes('doc') &&
          f.relativePath.toLowerCase().includes(pattern)
        );

        if (!hasDoc) {
          tribal.critical_undocumented.push({
            component: pattern.charAt(0).toUpperCase() + pattern.slice(1),
            type: 'Module',
            impact: 'High risk if key developers leave',
            effort_days: Math.ceil(criticalFiles.length * 0.5)
          });
        }
      }
    }

    return tribal;
  }

  /**
   * Generate remediation plan
   */
  generateRemediationPlan(result) {
    const priorities = [];

    // Critical: Low bus factor
    if (result.tribal_knowledge.bus_factor <= 2) {
      priorities.push({
        task: 'Document critical systems to reduce tribal knowledge risk',
        effort_days: result.tribal_knowledge.critical_undocumented.reduce((sum, item) => sum + item.effort_days, 0),
        impact: 'HIGH'
      });
    }

    // High: Missing API documentation
    if (result.coverage.api_documentation.total > 0 &&
        result.coverage.api_documentation.documented < result.coverage.api_documentation.total * 0.5) {
      const missing = result.coverage.api_documentation.total - result.coverage.api_documentation.documented;
      priorities.push({
        task: `Document ${missing} undocumented API endpoints`,
        effort_days: Math.ceil(missing * 0.25),
        impact: 'HIGH'
      });
    }

    // High: Missing README
    if (!result.coverage.project_docs.readme) {
      priorities.push({
        task: 'Create comprehensive README.md',
        effort_days: 1,
        impact: 'HIGH'
      });
    }

    // Medium: Missing architecture docs
    if (!result.coverage.project_docs.architecture) {
      priorities.push({
        task: 'Create architecture documentation',
        effort_days: 3,
        impact: 'MEDIUM'
      });
    }

    // Medium: Low code comment ratio
    if (result.coverage.code_comments.ratio < 0.1) {
      priorities.push({
        task: `Add comments to ${result.coverage.code_comments.files_without_comments} files`,
        effort_days: Math.ceil(result.coverage.code_comments.files_without_comments * 0.1),
        impact: 'MEDIUM'
      });
    }

    // Low: Missing contributing guide
    if (!result.coverage.project_docs.contributing) {
      priorities.push({
        task: 'Create CONTRIBUTING.md guide',
        effort_days: 1,
        impact: 'LOW'
      });
    }

    // Low: Outdated documentation
    if (result.quality.average_age_days > 365) {
      priorities.push({
        task: 'Update outdated documentation',
        effort_days: 2,
        impact: 'LOW'
      });
    }

    const totalEffort = priorities.reduce((sum, p) => sum + p.effort_days, 0);

    return {
      total_effort_days: totalEffort,
      priorities: priorities
    };
  }
}

export default DocumentationGapAnalyzer;
