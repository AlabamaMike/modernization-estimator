/**
 * Code complexity and quality metrics calculation
 */

/**
 * Calculate cyclomatic complexity for a code block
 * Simplified version - counts decision points
 */
export function calculateCyclomaticComplexity(code) {
  // Count decision points: if, for, while, case, catch, &&, ||, ?
  const patterns = [
    /\bif\s*\(/g,
    /\bfor\s*\(/g,
    /\bwhile\s*\(/g,
    /\bcase\s+/g,
    /\bcatch\s*\(/g,
    /\&\&/g,
    /\|\|/g,
    /\?/g
  ];

  let complexity = 1; // Base complexity

  for (const pattern of patterns) {
    const matches = code.match(pattern);
    if (matches) {
      complexity += matches.length;
    }
  }

  return complexity;
}

/**
 * Calculate cognitive complexity (readability)
 */
export function calculateCognitiveComplexity(code) {
  let complexity = 0;
  let nestingLevel = 0;

  const lines = code.split('\n');

  for (const line of lines) {
    const trimmed = line.trim();

    // Increase nesting
    if (/{/.test(trimmed)) {
      nestingLevel++;
    }

    // Decrease nesting
    if (/}/.test(trimmed)) {
      nestingLevel = Math.max(0, nestingLevel - 1);
    }

    // Add complexity for control structures
    if (/\b(if|for|while|switch)\b/.test(trimmed)) {
      complexity += 1 + nestingLevel;
    }

    // Add complexity for logical operators
    const logicalOps = (trimmed.match(/(\&\&|\|\|)/g) || []).length;
    complexity += logicalOps;
  }

  return complexity;
}

/**
 * Detect code smells
 */
export function detectCodeSmells(code, filePath) {
  const smells = [];

  // Long method (>50 lines)
  const lines = code.split('\n').filter(l => l.trim() !== '');
  if (lines.length > 50) {
    smells.push({
      type: 'LongMethod',
      severity: 'MEDIUM',
      location: filePath,
      lines: lines.length,
      message: `Method has ${lines.length} lines (threshold: 50)`
    });
  }

  // Deep nesting (>4 levels)
  let maxNesting = 0;
  let currentNesting = 0;
  for (const line of lines) {
    currentNesting += (line.match(/{/g) || []).length;
    currentNesting -= (line.match(/}/g) || []).length;
    maxNesting = Math.max(maxNesting, currentNesting);
  }

  if (maxNesting > 4) {
    smells.push({
      type: 'DeepNesting',
      severity: 'HIGH',
      location: filePath,
      depth: maxNesting,
      message: `Maximum nesting depth of ${maxNesting} (threshold: 4)`
    });
  }

  // Magic numbers
  const magicNumbers = code.match(/\b\d{2,}\b/g);
  if (magicNumbers && magicNumbers.length > 5) {
    smells.push({
      type: 'MagicNumbers',
      severity: 'LOW',
      location: filePath,
      count: magicNumbers.length,
      message: `Found ${magicNumbers.length} magic numbers`
    });
  }

  // TODO/FIXME comments
  const todos = (code.match(/\/\/\s*(TODO|FIXME|HACK|XXX)/gi) || []).length;
  if (todos > 0) {
    smells.push({
      type: 'TechnicalDebt',
      severity: 'LOW',
      location: filePath,
      count: todos,
      message: `Found ${todos} TODO/FIXME comments`
    });
  }

  // Duplicated code (simple check for repeated lines)
  const lineCounts = {};
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.length > 20) {
      lineCounts[trimmed] = (lineCounts[trimmed] || 0) + 1;
    }
  }

  const duplicates = Object.values(lineCounts).filter(count => count > 2).length;
  if (duplicates > 0) {
    smells.push({
      type: 'DuplicatedCode',
      severity: 'MEDIUM',
      location: filePath,
      count: duplicates,
      message: `Found ${duplicates} potentially duplicated code blocks`
    });
  }

  return smells;
}

/**
 * Calculate code quality score (0-100)
 */
export function calculateQualityScore(metrics) {
  let score = 100;

  // Penalize high complexity
  if (metrics.cyclomaticComplexity > 10) {
    score -= Math.min(30, (metrics.cyclomaticComplexity - 10) * 2);
  }

  // Penalize low test coverage
  if (metrics.testCoverage !== undefined) {
    score -= (100 - metrics.testCoverage) * 0.3;
  }

  // Penalize code smells
  if (metrics.codeSmells) {
    score -= Math.min(20, metrics.codeSmells.length * 2);
  }

  // Penalize low comment ratio
  if (metrics.commentRatio < 0.1) {
    score -= 10;
  }

  return Math.max(0, Math.round(score));
}

/**
 * Detect potential security issues
 */
export function detectSecurityIssues(code, filePath) {
  const issues = [];

  // SQL injection patterns
  if (/execute\s*\(\s*["'].*\+/.test(code) || /query\s*\(\s*["'].*\+/.test(code)) {
    issues.push({
      type: 'SQL_INJECTION',
      severity: 'HIGH',
      location: filePath,
      message: 'Potential SQL injection vulnerability'
    });
  }

  // Hardcoded secrets
  const secretPatterns = [
    /password\s*=\s*["'][^"']+["']/i,
    /api[_-]?key\s*=\s*["'][^"']+["']/i,
    /secret\s*=\s*["'][^"']+["']/i,
    /token\s*=\s*["'][^"']+["']/i
  ];

  for (const pattern of secretPatterns) {
    if (pattern.test(code)) {
      issues.push({
        type: 'HARDCODED_SECRET',
        severity: 'CRITICAL',
        location: filePath,
        message: 'Hardcoded credentials detected'
      });
      break;
    }
  }

  // Eval usage
  if (/\beval\s*\(/.test(code)) {
    issues.push({
      type: 'UNSAFE_EVAL',
      severity: 'HIGH',
      location: filePath,
      message: 'Use of eval() detected'
    });
  }

  // Command injection
  if (/exec\s*\(/.test(code) || /system\s*\(/.test(code)) {
    issues.push({
      type: 'COMMAND_INJECTION',
      severity: 'HIGH',
      location: filePath,
      message: 'Potential command injection vulnerability'
    });
  }

  return issues;
}

/**
 * Calculate maintainability index
 * MI = 171 - 5.2 * ln(Halstead Volume) - 0.23 * (Cyclomatic Complexity) - 16.2 * ln(Lines of Code)
 */
export function calculateMaintainabilityIndex(metrics) {
  const { cyclomaticComplexity, linesOfCode } = metrics;

  // Simplified version without Halstead Volume
  const mi = 171 - 0.23 * cyclomaticComplexity - 16.2 * Math.log(linesOfCode || 1);

  return Math.max(0, Math.min(100, Math.round(mi)));
}

export default {
  calculateCyclomaticComplexity,
  calculateCognitiveComplexity,
  detectCodeSmells,
  calculateQualityScore,
  detectSecurityIssues,
  calculateMaintainabilityIndex
};
