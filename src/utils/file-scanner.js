/**
 * File scanning utilities for repository analysis
 */

import fs from 'fs/promises';
import path from 'path';
import { glob } from 'glob';
import ignore from 'ignore';

/**
 * Scan directory and return all files matching patterns
 */
export async function scanRepository(repositoryPath, options = {}) {
  const {
    includePatterns = ['**/*'],
    excludePatterns = ['**/node_modules/**', '**/.git/**', '**/dist/**', '**/build/**'],
    maxDepth = Infinity
  } = options;

  const files = [];
  const ig = ignore().add(excludePatterns);

  try {
    // Use glob to find files
    const matches = await glob(includePatterns, {
      cwd: repositoryPath,
      ignore: excludePatterns,
      nodir: true,
      dot: false,
      absolute: false
    });

    for (const relativePath of matches) {
      if (!ig.ignores(relativePath)) {
        const fullPath = path.join(repositoryPath, relativePath);
        try {
          const stats = await fs.stat(fullPath);
          if (stats.isFile()) {
            files.push({
              path: fullPath,
              relativePath,
              size: stats.size,
              modified: stats.mtime
            });
          }
        } catch (err) {
          // Skip files that can't be accessed
          console.warn(`Warning: Could not access ${fullPath}`);
        }
      }
    }
  } catch (err) {
    console.error('Error scanning repository:', err.message);
  }

  return files;
}

/**
 * Detect programming language from file extension
 */
export function detectLanguage(filePath) {
  const ext = path.extname(filePath).toLowerCase();

  const languageMap = {
    '.js': 'JavaScript',
    '.jsx': 'JavaScript',
    '.ts': 'TypeScript',
    '.tsx': 'TypeScript',
    '.py': 'Python',
    '.java': 'Java',
    '.c': 'C',
    '.cpp': 'C++',
    '.cs': 'C#',
    '.rb': 'Ruby',
    '.php': 'PHP',
    '.go': 'Go',
    '.rs': 'Rust',
    '.swift': 'Swift',
    '.kt': 'Kotlin',
    '.scala': 'Scala',
    '.r': 'R',
    '.m': 'Objective-C',
    '.pl': 'Perl',
    '.sh': 'Shell',
    '.sql': 'SQL',
    '.html': 'HTML',
    '.css': 'CSS',
    '.scss': 'SCSS',
    '.less': 'LESS',
    '.xml': 'XML',
    '.json': 'JSON',
    '.yaml': 'YAML',
    '.yml': 'YAML',
    '.md': 'Markdown',
    '.cob': 'COBOL',
    '.cbl': 'COBOL',
    '.vb': 'Visual Basic',
    '.dart': 'Dart',
    '.lua': 'Lua',
    '.vim': 'VimScript'
  };

  return languageMap[ext] || 'Unknown';
}

/**
 * Count lines of code in a file
 */
export async function countLinesOfCode(filePath) {
  try {
    const content = await fs.readFile(filePath, 'utf-8');
    const lines = content.split('\n');

    let totalLines = lines.length;
    let codeLines = 0;
    let commentLines = 0;
    let blankLines = 0;

    const language = detectLanguage(filePath);
    const commentPatterns = getCommentPatterns(language);

    for (let line of lines) {
      line = line.trim();

      if (line === '') {
        blankLines++;
      } else if (isComment(line, commentPatterns)) {
        commentLines++;
      } else {
        codeLines++;
      }
    }

    return {
      total: totalLines,
      code: codeLines,
      comments: commentLines,
      blank: blankLines
    };
  } catch (err) {
    return {
      total: 0,
      code: 0,
      comments: 0,
      blank: 0
    };
  }
}

/**
 * Get comment patterns for different languages
 */
function getCommentPatterns(language) {
  const patterns = {
    'JavaScript': [/^\/\//, /^\/\*/, /^\*/, /^\*\//],
    'TypeScript': [/^\/\//, /^\/\*/, /^\*/, /^\*\//],
    'Python': [/^#/, /^'''/, /^"""/],
    'Java': [/^\/\//, /^\/\*/, /^\*/, /^\*\//],
    'C': [/^\/\//, /^\/\*/, /^\*/, /^\*\//],
    'C++': [/^\/\//, /^\/\*/, /^\*/, /^\*\//],
    'C#': [/^\/\//, /^\/\*/, /^\*/, /^\*\//],
    'Ruby': [/^#/, /^=begin/, /^=end/],
    'PHP': [/^\/\//, /^\/\*/, /^\*/, /^#/],
    'Go': [/^\/\//, /^\/\*/, /^\*/],
    'Rust': [/^\/\//, /^\/\*/, /^\*/],
    'HTML': [/^<!--/, /^-->/],
    'CSS': [/^\/\*/, /^\*/, /^\*\//],
    'SQL': [/^--/, /^\/\*/]
  };

  return patterns[language] || [/^\/\//, /^\/\*/, /^#/];
}

/**
 * Check if a line is a comment
 */
function isComment(line, patterns) {
  return patterns.some(pattern => pattern.test(line));
}

/**
 * Read file content safely
 */
export async function readFileSafe(filePath) {
  try {
    return await fs.readFile(filePath, 'utf-8');
  } catch (err) {
    console.warn(`Warning: Could not read ${filePath}: ${err.message}`);
    return '';
  }
}

/**
 * Check if repository exists and is accessible
 */
export async function validateRepository(repositoryPath) {
  try {
    const stats = await fs.stat(repositoryPath);
    if (!stats.isDirectory()) {
      throw new Error('Path is not a directory');
    }
    return true;
  } catch (err) {
    throw new Error(`Invalid repository path: ${err.message}`);
  }
}

export default {
  scanRepository,
  detectLanguage,
  countLinesOfCode,
  readFileSafe,
  validateRepository
};
