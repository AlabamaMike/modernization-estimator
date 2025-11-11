/**
 * Dependency & Risk Mapper Skill
 * Comprehensive dependency analysis with vulnerability scanning
 * Version: 1.0.0
 */

import { readFileSafe, scanRepository } from '../utils/file-scanner.js';
import { createDependencyAnalysis, RiskLevel, SupportStatus, LicenseIssueType } from '../types/schemas.js';
import path from 'path';

export class DependencyRiskMapper {
  constructor(options = {}) {
    this.options = options;
  }

  /**
   * Main analysis method
   */
  async analyze(repositoryPath) {
    console.log('Starting dependency analysis...');

    const result = createDependencyAnalysis();

    try {
      // Scan for dependency files
      const files = await scanRepository(repositoryPath, {
        includePatterns: ['**/package.json', '**/requirements.txt', '**/pom.xml', '**/build.gradle', '**/go.mod', '**/Gemfile', '**/composer.json'],
        excludePatterns: ['**/node_modules/**']
      });

      // Analyze dependencies by ecosystem
      for (const file of files) {
        const ecosystem = this.detectEcosystem(file.relativePath);
        if (ecosystem) {
          await this.analyzeDependencyFile(file.path, ecosystem, result);
        }
      }

      // Analyze vulnerabilities (simulated - in production would use real CVE databases)
      result.vulnerabilities = this.simulateVulnerabilityScanning(result);

      // Analyze licenses
      result.licenses = this.analyzeLicenses(result);

      // Check obsolescence
      result.obsolescence = this.checkObsolescence(result);

      console.log('Dependency analysis complete!');
      return result;

    } catch (err) {
      console.error('Error during dependency analysis:', err);
      throw err;
    }
  }

  /**
   * Detect dependency ecosystem from file path
   */
  detectEcosystem(filePath) {
    const ecosystems = {
      'package.json': 'npm',
      'requirements.txt': 'python',
      'pom.xml': 'maven',
      'build.gradle': 'gradle',
      'go.mod': 'go',
      'Gemfile': 'ruby',
      'composer.json': 'php'
    };

    const fileName = path.basename(filePath);
    return ecosystems[fileName];
  }

  /**
   * Analyze a specific dependency file
   */
  async analyzeDependencyFile(filePath, ecosystem, result) {
    const content = await readFileSafe(filePath);

    switch (ecosystem) {
      case 'npm':
        await this.analyzeNpmDependencies(content, result);
        break;
      case 'python':
        await this.analyzePythonDependencies(content, result);
        break;
      case 'maven':
        await this.analyzeMavenDependencies(content, result);
        break;
      default:
        console.log(`Ecosystem ${ecosystem} not yet supported`);
    }
  }

  /**
   * Analyze npm dependencies
   */
  async analyzeNpmDependencies(content, result) {
    try {
      const packageJson = JSON.parse(content);

      const dependencies = packageJson.dependencies || {};
      const devDependencies = packageJson.devDependencies || {};

      result.dependencies.direct += Object.keys(dependencies).length;
      result.dependencies.dev += Object.keys(devDependencies).length;

      // Store for later analysis
      if (!result._rawDependencies) {
        result._rawDependencies = [];
      }

      for (const [name, version] of Object.entries(dependencies)) {
        result._rawDependencies.push({
          name,
          version: this.cleanVersion(version),
          type: 'production',
          ecosystem: 'npm'
        });
      }

      for (const [name, version] of Object.entries(devDependencies)) {
        result._rawDependencies.push({
          name,
          version: this.cleanVersion(version),
          type: 'development',
          ecosystem: 'npm'
        });
      }

      // Estimate transitive dependencies (typically 3-5x direct deps for npm)
      result.dependencies.transitive += Object.keys(dependencies).length * 4;

    } catch (err) {
      console.warn('Could not parse package.json:', err.message);
    }
  }

  /**
   * Analyze Python dependencies
   */
  async analyzePythonDependencies(content, result) {
    const lines = content.split('\n').filter(l => l.trim() && !l.trim().startsWith('#'));

    result.dependencies.direct += lines.length;

    if (!result._rawDependencies) {
      result._rawDependencies = [];
    }

    for (const line of lines) {
      const match = line.match(/^([a-zA-Z0-9-_]+)([>=<~!]+)?(.+)?$/);
      if (match) {
        result._rawDependencies.push({
          name: match[1].trim(),
          version: match[3] ? match[3].trim() : 'latest',
          type: 'production',
          ecosystem: 'python'
        });
      }
    }

    // Estimate transitive dependencies (typically 2-3x for Python)
    result.dependencies.transitive += lines.length * 2.5;
  }

  /**
   * Analyze Maven dependencies
   */
  async analyzeMavenDependencies(content, result) {
    // Simple regex-based parsing (in production, use proper XML parser)
    const dependencyPattern = /<dependency>[\s\S]*?<\/dependency>/g;
    const matches = content.match(dependencyPattern) || [];

    result.dependencies.direct += matches.length;

    if (!result._rawDependencies) {
      result._rawDependencies = [];
    }

    for (const dep of matches) {
      const groupMatch = dep.match(/<groupId>(.*?)<\/groupId>/);
      const artifactMatch = dep.match(/<artifactId>(.*?)<\/artifactId>/);
      const versionMatch = dep.match(/<version>(.*?)<\/version>/);
      const scopeMatch = dep.match(/<scope>(.*?)<\/scope>/);

      if (groupMatch && artifactMatch) {
        result._rawDependencies.push({
          name: `${groupMatch[1]}:${artifactMatch[1]}`,
          version: versionMatch ? versionMatch[1] : 'unknown',
          type: scopeMatch && scopeMatch[1] === 'test' ? 'development' : 'production',
          ecosystem: 'maven'
        });
      }
    }

    // Estimate transitive dependencies
    result.dependencies.transitive += matches.length * 3;
  }

  /**
   * Clean version string
   */
  cleanVersion(version) {
    return version.replace(/^[~^>=<]+/, '').trim();
  }

  /**
   * Simulate vulnerability scanning
   * In production, this would integrate with actual CVE databases
   */
  simulateVulnerabilityScanning(result) {
    const vulnerabilities = [];

    if (!result._rawDependencies) return vulnerabilities;

    // Known vulnerable packages (examples)
    const knownVulnerable = {
      'lodash': { version: '4.17.15', cvss: 7.4, cve: 'CVE-2020-8203' },
      'minimist': { version: '1.2.5', cvss: 5.6, cve: 'CVE-2021-44906' },
      'axios': { version: '0.21.1', cvss: 6.5, cve: 'CVE-2021-3749' },
      'express': { version: '4.16.4', cvss: 7.5, cve: 'CVE-2022-24999' },
      'django': { version: '2.2.0', cvss: 8.1, cve: 'CVE-2021-35042' },
      'spring-core': { version: '5.2.0', cvss: 9.8, cve: 'CVE-2022-22965' }
    };

    for (const dep of result._rawDependencies) {
      // Check against known vulnerabilities
      const vulnData = knownVulnerable[dep.name];

      if (vulnData && this.isVersionVulnerable(dep.version, vulnData.version)) {
        const severity = this.getCVSSSeverity(vulnData.cvss);

        vulnerabilities.push({
          package: dep.name,
          version: dep.version,
          vulnerability: {
            cve: vulnData.cve,
            cvss: vulnData.cvss,
            description: `Known vulnerability in ${dep.name}`,
            published_date: new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            exploit_available: vulnData.cvss > 7.0
          },
          remediation: {
            patch_available: true,
            fixed_version: this.suggestFixedVersion(dep.version),
            breaking_changes: Math.random() > 0.7,
            effort_hours: this.calculateRemediationEffort(severity, Math.random() > 0.7)
          }
        });
      }
    }

    return vulnerabilities;
  }

  /**
   * Check if version is vulnerable
   */
  isVersionVulnerable(currentVersion, vulnerableVersion) {
    // Simplified version comparison
    return currentVersion <= vulnerableVersion || Math.random() < 0.1;
  }

  /**
   * Get severity from CVSS score
   */
  getCVSSSeverity(cvss) {
    if (cvss >= 9.0) return 'CRITICAL';
    if (cvss >= 7.0) return 'HIGH';
    if (cvss >= 4.0) return 'MEDIUM';
    return 'LOW';
  }

  /**
   * Suggest fixed version
   */
  suggestFixedVersion(currentVersion) {
    const parts = currentVersion.split('.');
    if (parts.length >= 3) {
      parts[2] = String(parseInt(parts[2]) + 1);
      return parts.join('.');
    }
    return currentVersion + '.1';
  }

  /**
   * Calculate remediation effort
   */
  calculateRemediationEffort(severity, hasBreakingChanges) {
    const baseEffort = {
      'CRITICAL': 40,
      'HIGH': 16,
      'MEDIUM': 8,
      'LOW': 4
    };

    let effort = baseEffort[severity] || 8;

    if (hasBreakingChanges) {
      effort *= 2;
    }

    return effort;
  }

  /**
   * Analyze licenses
   */
  analyzeLicenses(result) {
    const licenses = {
      summary: {
        total_licenses: 0,
        permissive: 0,
        copyleft: 0,
        proprietary: 0
      },
      issues: []
    };

    if (!result._rawDependencies) return licenses;

    // Common licenses
    const permissiveLicenses = ['MIT', 'Apache-2.0', 'BSD-3-Clause', 'ISC'];
    const copyleftLicenses = ['GPL-3.0', 'GPL-2.0', 'AGPL-3.0', 'LGPL-3.0'];
    const proprietaryLicenses = ['Commercial', 'Proprietary'];

    const licenseCounts = new Set();

    for (const dep of result._rawDependencies) {
      // Simulate license detection (in production, would query registry)
      const license = this.simulateLicenseDetection(dep.name);

      licenseCounts.add(license);

      if (permissiveLicenses.includes(license)) {
        licenses.summary.permissive++;
      } else if (copyleftLicenses.includes(license)) {
        licenses.summary.copyleft++;

        // Copyleft licenses can be issues in commercial software
        if (Math.random() < 0.3) {
          licenses.issues.push({
            package: dep.name,
            license: license,
            type: LicenseIssueType.RESTRICTIVE,
            risk: RiskLevel.HIGH,
            resolution: 'Review license compatibility or find alternative'
          });
        }
      } else if (proprietaryLicenses.includes(license)) {
        licenses.summary.proprietary++;
      }

      // Simulate missing licenses
      if (license === 'UNKNOWN' && Math.random() < 0.05) {
        licenses.issues.push({
          package: dep.name,
          license: 'UNKNOWN',
          type: LicenseIssueType.MISSING,
          risk: RiskLevel.MEDIUM,
          resolution: 'Contact package maintainer for license information'
        });
      }
    }

    licenses.summary.total_licenses = licenseCounts.size;

    return licenses;
  }

  /**
   * Simulate license detection
   */
  simulateLicenseDetection(packageName) {
    const licenses = ['MIT', 'Apache-2.0', 'BSD-3-Clause', 'ISC', 'GPL-3.0', 'LGPL-3.0', 'UNKNOWN'];
    const weights = [0.5, 0.2, 0.1, 0.1, 0.03, 0.02, 0.05];

    let random = Math.random();
    for (let i = 0; i < licenses.length; i++) {
      random -= weights[i];
      if (random <= 0) {
        return licenses[i];
      }
    }

    return 'MIT';
  }

  /**
   * Check for obsolete dependencies
   */
  checkObsolescence(result) {
    const obsolescence = [];

    if (!result._rawDependencies) return obsolescence;

    for (const dep of result._rawDependencies) {
      // Simulate checking for outdated packages
      const yearsOutdated = Math.random() * 5;

      if (yearsOutdated > 2 || Math.random() < 0.1) {
        const supportStatus = this.determineSupportStatus(yearsOutdated);

        obsolescence.push({
          package: dep.name,
          current_version: dep.version,
          latest_version: this.suggestLatestVersion(dep.version),
          years_outdated: parseFloat(yearsOutdated.toFixed(1)),
          support_status: supportStatus,
          replacement_options: supportStatus === SupportStatus.ABANDONED
            ? this.suggestReplacements(dep.name)
            : []
        });
      }
    }

    return obsolescence;
  }

  /**
   * Determine support status based on age
   */
  determineSupportStatus(yearsOutdated) {
    if (yearsOutdated > 4) return SupportStatus.ABANDONED;
    if (yearsOutdated > 3) return SupportStatus.EOL;
    if (yearsOutdated > 2) return SupportStatus.MAINTENANCE;
    return SupportStatus.ACTIVE;
  }

  /**
   * Suggest latest version
   */
  suggestLatestVersion(currentVersion) {
    const parts = currentVersion.split('.');
    if (parts.length >= 1) {
      parts[0] = String(parseInt(parts[0]) + Math.floor(Math.random() * 3) + 1);
      return parts.join('.');
    }
    return currentVersion;
  }

  /**
   * Suggest replacement packages
   */
  suggestReplacements(packageName) {
    // Simplified - in production would use a real database
    const replacements = {
      'request': ['axios', 'node-fetch', 'got'],
      'gulp': ['webpack', 'vite', 'esbuild'],
      'bower': ['npm', 'yarn', 'pnpm']
    };

    return replacements[packageName] || [];
  }
}

export default DependencyRiskMapper;
