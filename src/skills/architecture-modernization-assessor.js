/**
 * Architecture Modernization Assessor Skill
 * Evaluate system architecture for cloud migration and modernization pathways
 * Version: 1.0.0
 */

import { scanRepository, detectLanguage, readFileSafe } from '../utils/file-scanner.js';
import { createArchitectureAssessment, ArchitectureStyle, DatabaseCoupling, RiskLevel } from '../types/schemas.js';
import path from 'path';

export class ArchitectureModernizationAssessor {
  constructor(options = {}) {
    this.options = options;
  }

  /**
   * Main assessment method
   */
  async assess(repositoryPath, legacyAnalysis = null) {
    console.log('Starting architecture assessment...');

    const result = createArchitectureAssessment();

    try {
      // Scan repository
      const files = await scanRepository(repositoryPath, {
        excludePatterns: ['**/node_modules/**', '**/.git/**', '**/dist/**', '**/build/**']
      });

      // Analyze current architecture
      result.current_architecture = await this.analyzeCurrentArchitecture(files, repositoryPath);

      // Assess cloud readiness
      result.cloud_readiness = await this.assessCloudReadiness(files, repositoryPath);

      // Propose target architecture
      result.proposed_architecture = await this.proposeArchitecture(
        result.current_architecture,
        result.cloud_readiness,
        legacyAnalysis
      );

      console.log('Architecture assessment complete!');
      return result;

    } catch (err) {
      console.error('Error during architecture assessment:', err);
      throw err;
    }
  }

  /**
   * Analyze current architecture style and characteristics
   */
  async analyzeCurrentArchitecture(files, repositoryPath) {
    const architecture = {
      style: ArchitectureStyle.MONOLITH,
      components: 0,
      integration_points: 0,
      database_coupling: DatabaseCoupling.MEDIUM
    };

    // Detect architecture style based on project structure
    const hasServices = files.some(f => f.relativePath.includes('service'));
    const hasControllers = files.some(f => f.relativePath.includes('controller'));
    const hasModules = files.some(f => f.relativePath.includes('module'));
    const hasPackages = files.some(f => f.relativePath.includes('package'));

    // Count components (directories at second level)
    const componentDirs = new Set();
    for (const file of files) {
      const parts = file.relativePath.split(path.sep);
      if (parts.length > 2) {
        componentDirs.add(parts[1]);
      }
    }

    architecture.components = componentDirs.size;

    // Detect architecture style
    if (hasServices && architecture.components > 5) {
      if (architecture.components > 10) {
        architecture.style = ArchitectureStyle.MICROSERVICES;
      } else {
        architecture.style = ArchitectureStyle.SOA;
      }
    } else if (hasModules && architecture.components > 3) {
      architecture.style = ArchitectureStyle.HYBRID;
    } else {
      architecture.style = ArchitectureStyle.MONOLITH;
    }

    // Analyze integration points
    architecture.integration_points = await this.countIntegrationPoints(files);

    // Analyze database coupling
    architecture.database_coupling = await this.analyzeDatabaseCoupling(files, repositoryPath);

    return architecture;
  }

  /**
   * Count integration points (API calls, database connections, etc.)
   */
  async countIntegrationPoints(files) {
    let count = 0;

    const codeFiles = files.filter(f => {
      const lang = detectLanguage(f.path);
      return ['JavaScript', 'TypeScript', 'Python', 'Java', 'C#', 'Go', 'Ruby', 'PHP'].includes(lang);
    });

    for (const file of codeFiles.slice(0, 100)) { // Sample first 100 files
      try {
        const code = await readFileSafe(file.path);

        // Look for HTTP clients
        if (/axios|fetch|http\.get|http\.post|HttpClient|RestTemplate/i.test(code)) {
          count++;
        }

        // Look for database connections
        if (/mongoose|sequelize|prisma|typeorm|jdbc|SqlConnection/i.test(code)) {
          count++;
        }

        // Look for message queues
        if (/kafka|rabbitmq|sqs|pubsub|redis\.publish/i.test(code)) {
          count++;
        }
      } catch (err) {
        continue;
      }
    }

    return count;
  }

  /**
   * Analyze database coupling level
   */
  async analyzeDatabaseCoupling(files, repositoryPath) {
    const dbFiles = files.filter(f =>
      f.relativePath.includes('model') ||
      f.relativePath.includes('entity') ||
      f.relativePath.includes('schema') ||
      f.relativePath.includes('migration')
    );

    const totalFiles = files.filter(f => {
      const lang = detectLanguage(f.path);
      return ['JavaScript', 'TypeScript', 'Python', 'Java', 'C#'].includes(lang);
    }).length;

    if (totalFiles === 0) return DatabaseCoupling.MEDIUM;

    const ratio = dbFiles.length / totalFiles;

    if (ratio > 0.3) return DatabaseCoupling.EXTREME;
    if (ratio > 0.2) return DatabaseCoupling.HIGH;
    if (ratio > 0.1) return DatabaseCoupling.MEDIUM;
    if (ratio > 0.05) return DatabaseCoupling.LOW;
    return DatabaseCoupling.NONE;
  }

  /**
   * Assess cloud readiness using Twelve-Factor methodology
   */
  async assessCloudReadiness(files, repositoryPath) {
    const cloudReadiness = {
      overall_score: 0,
      twelve_factor_compliance: [],
      blockers: []
    };

    // Check each of the twelve factors
    const factors = [
      { name: 'Codebase', check: this.checkCodebase.bind(this), weight: 5 },
      { name: 'Dependencies', check: this.checkDependencies.bind(this), weight: 10 },
      { name: 'Config', check: this.checkConfig.bind(this), weight: 10 },
      { name: 'Backing Services', check: this.checkBackingServices.bind(this), weight: 8 },
      { name: 'Build/Release/Run', check: this.checkBuildReleaseRun.bind(this), weight: 8 },
      { name: 'Processes', check: this.checkProcesses.bind(this), weight: 10 },
      { name: 'Port Binding', check: this.checkPortBinding.bind(this), weight: 5 },
      { name: 'Concurrency', check: this.checkConcurrency.bind(this), weight: 8 },
      { name: 'Disposability', check: this.checkDisposability.bind(this), weight: 8 },
      { name: 'Dev/Prod Parity', check: this.checkDevProdParity.bind(this), weight: 8 },
      { name: 'Logs', check: this.checkLogs.bind(this), weight: 10 },
      { name: 'Admin Processes', check: this.checkAdminProcesses.bind(this), weight: 5 }
    ];

    let totalScore = 0;
    let totalWeight = 0;

    for (const factor of factors) {
      const result = await factor.check(files, repositoryPath);
      totalScore += result.compliant ? factor.weight : 0;
      totalWeight += factor.weight;

      cloudReadiness.twelve_factor_compliance.push({
        factor: factor.name,
        compliant: result.compliant,
        gap: result.gap,
        remediation_effort_hours: result.effort
      });

      if (!result.compliant && result.blocker) {
        cloudReadiness.blockers.push({
          issue: `${factor.name}: ${result.gap}`,
          severity: result.severity || RiskLevel.MEDIUM,
          mitigation: result.mitigation || 'Requires refactoring'
        });
      }
    }

    cloudReadiness.overall_score = Math.round((totalScore / totalWeight) * 100);

    return cloudReadiness;
  }

  /**
   * Twelve-Factor checks
   */

  async checkCodebase(files) {
    const hasGit = files.some(f => f.path.includes('.git'));
    const hasPackageJson = files.some(f => f.relativePath === 'package.json');
    const hasPomXml = files.some(f => f.relativePath === 'pom.xml');
    const hasRequirements = files.some(f => f.relativePath === 'requirements.txt');

    const compliant = hasGit && (hasPackageJson || hasPomXml || hasRequirements);

    return {
      compliant,
      gap: compliant ? '' : 'Repository not properly version controlled',
      effort: compliant ? 0 : 4,
      blocker: !hasGit
    };
  }

  async checkDependencies(files) {
    const hasPackageJson = files.some(f => f.relativePath === 'package.json');
    const hasPackageLock = files.some(f => f.relativePath === 'package-lock.json');
    const hasRequirements = files.some(f => f.relativePath === 'requirements.txt');
    const hasPomXml = files.some(f => f.relativePath === 'pom.xml');
    const hasGoMod = files.some(f => f.relativePath === 'go.mod');

    const compliant = (hasPackageJson && hasPackageLock) || hasRequirements || hasPomXml || hasGoMod;

    return {
      compliant,
      gap: compliant ? '' : 'Dependencies not explicitly declared',
      effort: compliant ? 0 : 8
    };
  }

  async checkConfig(files) {
    const hasEnvExample = files.some(f => f.relativePath.includes('.env.example') || f.relativePath.includes('env.sample'));
    const hasConfigFile = files.some(f => f.relativePath.includes('config'));

    // Check if config is hardcoded in files
    let hasHardcodedConfig = false;
    const sampleFiles = files.slice(0, 20);

    for (const file of sampleFiles) {
      const code = await readFileSafe(file.path);
      if (/const\s+\w+\s*=\s*["']http/.test(code) || /const\s+API_KEY\s*=/.test(code)) {
        hasHardcodedConfig = true;
        break;
      }
    }

    const compliant = hasEnvExample && !hasHardcodedConfig;

    return {
      compliant,
      gap: compliant ? '' : 'Configuration not externalized to environment',
      effort: compliant ? 0 : 16,
      severity: hasHardcodedConfig ? RiskLevel.HIGH : RiskLevel.MEDIUM
    };
  }

  async checkBackingServices(files) {
    // Assume compliant if using standard connection libraries
    return {
      compliant: true,
      gap: '',
      effort: 0
    };
  }

  async checkBuildReleaseRun(files) {
    const hasDockerfile = files.some(f => f.relativePath === 'Dockerfile');
    const hasCIConfig = files.some(f =>
      f.relativePath.includes('.github/workflows') ||
      f.relativePath.includes('.gitlab-ci.yml') ||
      f.relativePath.includes('Jenkinsfile')
    );

    const compliant = hasDockerfile && hasCIConfig;

    return {
      compliant,
      gap: compliant ? '' : 'Build/release/run stages not separated',
      effort: compliant ? 0 : 24
    };
  }

  async checkProcesses(files) {
    // Check for stateless indicators
    const hasSessionManagement = files.some(f => f.relativePath.includes('session'));

    return {
      compliant: !hasSessionManagement,
      gap: hasSessionManagement ? 'Application uses server-side session state' : '',
      effort: hasSessionManagement ? 40 : 0,
      blocker: hasSessionManagement,
      severity: RiskLevel.HIGH
    };
  }

  async checkPortBinding(files) {
    // Assume compliant for modern frameworks
    return {
      compliant: true,
      gap: '',
      effort: 0
    };
  }

  async checkConcurrency(files) {
    // Check for clustering or worker patterns
    const hasCluster = files.some(f => f.relativePath.includes('cluster') || f.relativePath.includes('worker'));

    return {
      compliant: hasCluster,
      gap: hasCluster ? '' : 'No horizontal scaling support detected',
      effort: hasCluster ? 0 : 32
    };
  }

  async checkDisposability(files) {
    const hasGracefulShutdown = files.some(f => f.relativePath.includes('shutdown') || f.relativePath.includes('cleanup'));

    return {
      compliant: hasGracefulShutdown,
      gap: hasGracefulShutdown ? '' : 'No graceful shutdown handling',
      effort: hasGracefulShutdown ? 0 : 16
    };
  }

  async checkDevProdParity(files) {
    const hasDocker = files.some(f => f.relativePath === 'Dockerfile');
    const hasDockerCompose = files.some(f => f.relativePath === 'docker-compose.yml');

    const compliant = hasDocker && hasDockerCompose;

    return {
      compliant,
      gap: compliant ? '' : 'Dev and prod environments not kept similar',
      effort: compliant ? 0 : 40
    };
  }

  async checkLogs(files) {
    // Check for logging frameworks
    let hasLogging = false;
    const sampleFiles = files.slice(0, 20);

    for (const file of sampleFiles) {
      const code = await readFileSafe(file.path);
      if (/winston|pino|log4j|logrus|slog/.test(code)) {
        hasLogging = true;
        break;
      }
    }

    return {
      compliant: hasLogging,
      gap: hasLogging ? '' : 'Logs not treated as event streams',
      effort: hasLogging ? 0 : 24
    };
  }

  async checkAdminProcesses(files) {
    const hasScripts = files.some(f => f.relativePath.includes('scripts') || f.relativePath.includes('migrations'));

    return {
      compliant: hasScripts,
      gap: hasScripts ? '' : 'No admin/maintenance scripts detected',
      effort: hasScripts ? 0 : 8
    };
  }

  /**
   * Propose target architecture based on current state
   */
  async proposeArchitecture(currentArch, cloudReadiness, legacyAnalysis) {
    const proposal = {
      target_style: '',
      services: [],
      migration_phases: []
    };

    // Determine target architecture
    if (currentArch.style === ArchitectureStyle.MICROSERVICES) {
      proposal.target_style = 'Cloud-Native Microservices';
    } else if (cloudReadiness.overall_score > 70) {
      proposal.target_style = 'Containerized Microservices';
    } else if (cloudReadiness.overall_score > 50) {
      proposal.target_style = 'Modular Monolith (Transitional)';
    } else {
      proposal.target_style = 'Replatformed Monolith';
    }

    // Propose service decomposition for monoliths
    if (currentArch.style === ArchitectureStyle.MONOLITH && currentArch.components > 3) {
      proposal.services = [
        {
          name: 'API Gateway',
          source_components: ['routing', 'middleware'],
          extraction_complexity: 'LOW',
          dependencies: []
        },
        {
          name: 'Core Business Logic',
          source_components: ['services', 'controllers'],
          extraction_complexity: 'MEDIUM',
          dependencies: ['database']
        },
        {
          name: 'Data Access Layer',
          source_components: ['models', 'repositories'],
          extraction_complexity: 'HIGH',
          dependencies: ['database']
        }
      ];
    }

    // Create migration phases
    const effortWeeks = this.estimateMigrationWeeks(currentArch, cloudReadiness, legacyAnalysis);

    proposal.migration_phases = [
      {
        phase: 1,
        description: 'Preparation and Analysis',
        duration_weeks: Math.ceil(effortWeeks * 0.15),
        services: ['Assessment', 'Planning', 'Team Setup']
      },
      {
        phase: 2,
        description: 'Cloud Readiness',
        duration_weeks: Math.ceil(effortWeeks * 0.25),
        services: ['Containerization', 'Config Externalization', 'CI/CD Setup']
      },
      {
        phase: 3,
        description: 'Migration Execution',
        duration_weeks: Math.ceil(effortWeeks * 0.45),
        services: ['Service Extraction', 'Database Migration', 'Testing']
      },
      {
        phase: 4,
        description: 'Optimization and Stabilization',
        duration_weeks: Math.ceil(effortWeeks * 0.15),
        services: ['Performance Tuning', 'Monitoring', 'Documentation']
      }
    ];

    return proposal;
  }

  /**
   * Estimate total migration weeks
   */
  estimateMigrationWeeks(currentArch, cloudReadiness, legacyAnalysis) {
    let baseWeeks = 12; // Minimum

    // Adjust based on architecture style
    if (currentArch.style === ArchitectureStyle.MONOLITH) {
      baseWeeks += currentArch.components * 2;
    }

    // Adjust based on cloud readiness
    const readinessGap = 100 - cloudReadiness.overall_score;
    baseWeeks += Math.ceil(readinessGap / 10);

    // Adjust based on technical debt (if provided)
    if (legacyAnalysis && legacyAnalysis.technical_debt) {
      const debtWeeks = Math.ceil(legacyAnalysis.technical_debt.total_hours / 40);
      baseWeeks += debtWeeks * 0.3; // 30% of debt work during migration
    }

    return Math.ceil(baseWeeks);
  }
}

export default ArchitectureModernizationAssessor;
