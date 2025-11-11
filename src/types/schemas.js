/**
 * Type definitions and schemas for the Modernization Estimator
 * Following the specification v1.0.0
 */

// Enums
export const RiskLevel = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  CRITICAL: 'CRITICAL'
};

export const Priority = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  CRITICAL: 'CRITICAL'
};

export const ArchitectureStyle = {
  MONOLITH: 'MONOLITH',
  SOA: 'SOA',
  MICROSERVICES: 'MICROSERVICES',
  HYBRID: 'HYBRID'
};

export const DatabaseCoupling = {
  NONE: 'NONE',
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  EXTREME: 'EXTREME'
};

export const SupportStatus = {
  ACTIVE: 'ACTIVE',
  MAINTENANCE: 'MAINTENANCE',
  EOL: 'EOL',
  ABANDONED: 'ABANDONED'
};

export const LicenseIssueType = {
  INCOMPATIBLE: 'INCOMPATIBLE',
  MISSING: 'MISSING',
  RESTRICTIVE: 'RESTRICTIVE'
};

export const TeamLevel = {
  JUNIOR: 'JUNIOR',
  MID: 'MID',
  SENIOR: 'SENIOR',
  PRINCIPAL: 'PRINCIPAL'
};

export const AnalysisDepth = {
  SHALLOW: 'shallow',
  STANDARD: 'standard',
  DEEP: 'deep'
};

export const RepositoryType = {
  GIT: 'git',
  SVN: 'svn',
  FILESYSTEM: 'filesystem'
};

// Legacy System Analyzer Schema
export const createLegacyAnalysisResult = () => ({
  summary: {
    total_files: 0,
    total_loc: 0,
    analysis_duration_seconds: 0
  },
  languages: [],
  complexity: {
    average: 0,
    median: 0,
    p95: 0,
    high_complexity_files: []
  },
  technical_debt: {
    total_hours: 0,
    debt_ratio: 0,
    by_category: []
  },
  recommendations: []
});

// Architecture Assessment Schema
export const createArchitectureAssessment = () => ({
  current_architecture: {
    style: ArchitectureStyle.MONOLITH,
    components: 0,
    integration_points: 0,
    database_coupling: DatabaseCoupling.MEDIUM
  },
  cloud_readiness: {
    overall_score: 0,
    twelve_factor_compliance: [],
    blockers: []
  },
  proposed_architecture: {
    target_style: '',
    services: [],
    migration_phases: []
  }
});

// Dependency Analysis Schema
export const createDependencyAnalysis = () => ({
  dependencies: {
    total: 0,
    direct: 0,
    transitive: 0,
    dev: 0
  },
  vulnerabilities: [],
  licenses: {
    summary: {
      total_licenses: 0,
      permissive: 0,
      copyleft: 0,
      proprietary: 0
    },
    issues: []
  },
  obsolescence: []
});

// Documentation Analysis Schema
export const createDocumentationAnalysis = () => ({
  coverage: {
    overall_percentage: 0,
    code_comments: {
      ratio: 0,
      files_without_comments: 0
    },
    api_documentation: {
      documented: 0,
      total: 0,
      missing: []
    },
    project_docs: {
      readme: false,
      contributing: false,
      architecture: false,
      setup: false
    }
  },
  quality: {
    average_age_days: 0,
    readability_score: 0,
    completeness_score: 0
  },
  tribal_knowledge: {
    risk_level: RiskLevel.MEDIUM,
    bus_factor: 0,
    critical_undocumented: []
  },
  remediation: {
    total_effort_days: 0,
    priorities: []
  }
});

// Effort Estimation Schema
export const createEffortEstimation = () => ({
  effort: {
    base_person_months: 0,
    adjusted_person_months: 0,
    confidence_intervals: {
      p10: 0,
      p50: 0,
      p80: 0,
      p95: 0
    }
  },
  timeline: {
    start_date: null,
    end_dates: {
      optimistic: null,
      expected: null,
      pessimistic: null
    },
    critical_path: [],
    phases: []
  },
  resources: {
    team_size: {
      average: 0,
      peak: 0
    },
    roles: []
  },
  investment: {
    development_cost: 0,
    infrastructure_cost: 0,
    licensing_cost: 0,
    training_cost: 0,
    opportunity_cost: 0,
    total: {
      low: 0,
      expected: 0,
      high: 0
    }
  },
  roi: {
    payback_months: 0,
    irr: 0,
    npv: 0,
    benefits: {
      operational_savings: 0,
      maintenance_reduction: 0,
      revenue_enablement: 0
    }
  },
  risks: []
});

// Configuration Profiles
export const ConfigurationProfiles = {
  conservative: {
    risk_tolerance: 'low',
    estimation_confidence: 'p80',
    buffer_percentage: 50,
    include_contingency: true,
    team_productivity: 0.7,
    learning_curve_factor: 1.5
  },
  balanced: {
    risk_tolerance: 'medium',
    estimation_confidence: 'p50',
    buffer_percentage: 30,
    include_contingency: true,
    team_productivity: 0.85,
    learning_curve_factor: 1.2
  },
  aggressive: {
    risk_tolerance: 'high',
    estimation_confidence: 'p20',
    buffer_percentage: 15,
    include_contingency: false,
    team_productivity: 1.0,
    learning_curve_factor: 1.0
  }
};

// Industry Benchmarks
export const IndustryBenchmarks = {
  'financial-services': {
    story_points_per_sprint: { min: 8, max: 12 },
    offshore_discount: 0.4,
    risk_buffer: { min: 0.4, max: 0.6 }
  },
  'healthcare': {
    story_points_per_sprint: { min: 10, max: 15 },
    offshore_discount: 0.5,
    risk_buffer: { min: 0.3, max: 0.5 }
  },
  'saas-b2b': {
    story_points_per_sprint: { min: 15, max: 25 },
    offshore_discount: 0.7,
    risk_buffer: { min: 0.2, max: 0.3 }
  },
  'ecommerce': {
    story_points_per_sprint: { min: 20, max: 30 },
    offshore_discount: 0.8,
    risk_buffer: { min: 0.15, max: 0.25 }
  },
  'manufacturing': {
    story_points_per_sprint: { min: 5, max: 10 },
    offshore_discount: 0.3,
    risk_buffer: { min: 0.5, max: 0.7 }
  }
};

// Effort Multipliers by Stack Migration
export const StackMultipliers = {
  'cobol-to-java': 3.5,
  'vb6-to-dotnet': 2.8,
  'php5-to-nodejs': 2.2,
  'monolith-to-microservices': 2.5,
  'onprem-to-cloud': 1.8
};

export default {
  RiskLevel,
  Priority,
  ArchitectureStyle,
  DatabaseCoupling,
  SupportStatus,
  LicenseIssueType,
  TeamLevel,
  AnalysisDepth,
  RepositoryType,
  createLegacyAnalysisResult,
  createArchitectureAssessment,
  createDependencyAnalysis,
  createDocumentationAnalysis,
  createEffortEstimation,
  ConfigurationProfiles,
  IndustryBenchmarks,
  StackMultipliers
};
