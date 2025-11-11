/**
 * Modernization Effort Estimator Skill
 * Synthesizes all assessment findings into comprehensive estimates
 * Version: 1.0.0
 */

import { createEffortEstimation, TeamLevel, ConfigurationProfiles, IndustryBenchmarks } from '../types/schemas.js';
import { create, all } from 'mathjs';

const math = create(all);

export class ModernizationEffortEstimator {
  constructor(options = {}) {
    this.options = {
      profile: options.profile || 'balanced',
      industry: options.industry || 'saas-b2b',
      teamRates: options.teamRates || this.getDefaultRates(),
      ...options
    };

    this.config = ConfigurationProfiles[this.options.profile];
    this.benchmark = IndustryBenchmarks[this.options.industry] || IndustryBenchmarks['saas-b2b'];
  }

  /**
   * Main estimation method
   */
  async estimate(assessments) {
    console.log('Starting effort estimation...');

    const {
      legacyAnalysis,
      architectureAssessment,
      dependencyAnalysis,
      documentationAnalysis
    } = assessments;

    const result = createEffortEstimation();

    try {
      // Calculate base effort
      const baseEffort = this.calculateBaseEffort(
        legacyAnalysis,
        architectureAssessment,
        dependencyAnalysis,
        documentationAnalysis
      );

      // Apply adjustment factors
      const adjustedEffort = this.applyAdjustmentFactors(baseEffort, assessments);

      // Run Monte Carlo simulation for confidence intervals
      const effortWithConfidence = this.monteCarloSimulation(adjustedEffort, assessments);

      result.effort = effortWithConfidence;

      // Calculate timeline
      result.timeline = this.calculateTimeline(effortWithConfidence, assessments);

      // Determine resource requirements
      result.resources = this.calculateResources(effortWithConfidence, result.timeline);

      // Calculate investment
      result.investment = this.calculateInvestment(result.resources, assessments);

      // Calculate ROI
      result.roi = this.calculateROI(result.investment, assessments);

      // Identify and quantify risks
      result.risks = this.identifyRisks(assessments, result);

      console.log('Effort estimation complete!');
      return result;

    } catch (err) {
      console.error('Error during effort estimation:', err);
      throw err;
    }
  }

  /**
   * Calculate base effort using multiple methods
   */
  calculateBaseEffort(legacyAnalysis, architectureAssessment, dependencyAnalysis, documentationAnalysis) {
    let totalHours = 0;

    // 1. Technical debt remediation
    if (legacyAnalysis && legacyAnalysis.technical_debt) {
      totalHours += legacyAnalysis.technical_debt.total_hours;
    }

    // 2. Architecture modernization
    if (architectureAssessment && architectureAssessment.cloud_readiness) {
      const remediationHours = architectureAssessment.cloud_readiness.twelve_factor_compliance
        .reduce((sum, factor) => sum + factor.remediation_effort_hours, 0);
      totalHours += remediationHours;
    }

    // 3. Dependency updates
    if (dependencyAnalysis && dependencyAnalysis.vulnerabilities) {
      const vulnHours = dependencyAnalysis.vulnerabilities
        .reduce((sum, vuln) => sum + vuln.remediation.effort_hours, 0);
      totalHours += vulnHours;
    }

    // 4. Documentation work
    if (documentationAnalysis && documentationAnalysis.remediation) {
      const docDays = documentationAnalysis.remediation.total_effort_days;
      totalHours += docDays * 8; // Convert days to hours
    }

    // 5. Migration overhead (20-40% additional)
    const migrationOverhead = totalHours * 0.3;
    totalHours += migrationOverhead;

    // 6. Testing and QA (25% of development)
    const testingHours = totalHours * 0.25;
    totalHours += testingHours;

    // Convert to person-months (160 hours per month)
    const personMonths = totalHours / 160;

    return {
      hours: totalHours,
      personMonths: parseFloat(personMonths.toFixed(2))
    };
  }

  /**
   * Apply adjustment factors based on profile and context
   */
  applyAdjustmentFactors(baseEffort, assessments) {
    let adjustedMonths = baseEffort.personMonths;

    // Team productivity factor
    adjustedMonths /= this.config.team_productivity;

    // Learning curve factor
    adjustedMonths *= this.config.learning_curve_factor;

    // Complexity factor (based on architecture)
    if (assessments.architectureAssessment) {
      const complexity = assessments.architectureAssessment.current_architecture.components;
      if (complexity > 20) {
        adjustedMonths *= 1.5;
      } else if (complexity > 10) {
        adjustedMonths *= 1.2;
      }
    }

    // Documentation quality factor
    if (assessments.documentationAnalysis) {
      const coverage = assessments.documentationAnalysis.coverage.overall_percentage;
      if (coverage < 40) {
        adjustedMonths *= 1.3;
      } else if (coverage < 60) {
        adjustedMonths *= 1.15;
      }
    }

    return {
      base_person_months: baseEffort.personMonths,
      adjusted_person_months: parseFloat(adjustedMonths.toFixed(2))
    };
  }

  /**
   * Monte Carlo simulation for confidence intervals
   */
  monteCarloSimulation(effort, assessments) {
    const iterations = 10000;
    const results = [];

    for (let i = 0; i < iterations; i++) {
      let estimate = effort.adjusted_person_months;

      // Scope creep (10-30% increase)
      const scopeCreep = 1 + (Math.random() * 0.2 + 0.1);
      estimate *= scopeCreep;

      // Technical issues (0-50% increase, triangular distribution)
      const techIssues = this.triangularRandom(1.0, 1.2, 1.5);
      estimate *= techIssues;

      // Team turnover (70% no impact, 20% 20% impact, 10% 50% impact)
      const rand = Math.random();
      const turnover = rand < 0.7 ? 1.0 : (rand < 0.9 ? 1.2 : 1.5);
      estimate *= turnover;

      results.push(estimate);
    }

    // Sort results
    results.sort((a, b) => a - b);

    return {
      ...effort,
      confidence_intervals: {
        p10: parseFloat(results[Math.floor(iterations * 0.1)].toFixed(2)),
        p50: parseFloat(results[Math.floor(iterations * 0.5)].toFixed(2)),
        p80: parseFloat(results[Math.floor(iterations * 0.8)].toFixed(2)),
        p95: parseFloat(results[Math.floor(iterations * 0.95)].toFixed(2))
      }
    };
  }

  /**
   * Triangular random distribution
   */
  triangularRandom(min, mode, max) {
    const u = Math.random();
    const f = (mode - min) / (max - min);

    if (u < f) {
      return min + Math.sqrt(u * (max - min) * (mode - min));
    } else {
      return max - Math.sqrt((1 - u) * (max - min) * (max - mode));
    }
  }

  /**
   * Calculate project timeline
   */
  calculateTimeline(effort, assessments) {
    const startDate = new Date();
    const personMonths = effort.adjusted_person_months;

    // Determine team size (balance between speed and coordination overhead)
    const teamSize = this.calculateOptimalTeamSize(personMonths);

    // Calculate duration in months
    const durationMonths = personMonths / teamSize;

    // Calculate end dates for different confidence levels
    const optimisticMonths = effort.confidence_intervals.p10 / teamSize;
    const expectedMonths = effort.confidence_intervals.p50 / teamSize;
    const pessimisticMonths = effort.confidence_intervals.p80 / teamSize;

    const timeline = {
      start_date: startDate.toISOString().split('T')[0],
      end_dates: {
        optimistic: this.addMonths(startDate, optimisticMonths),
        expected: this.addMonths(startDate, expectedMonths),
        pessimistic: this.addMonths(startDate, pessimisticMonths)
      },
      critical_path: this.identifyCriticalPath(assessments),
      phases: this.createPhases(expectedMonths)
    };

    return timeline;
  }

  /**
   * Calculate optimal team size
   */
  calculateOptimalTeamSize(personMonths) {
    // Use Brooks's Law considerations
    if (personMonths < 6) return 2;
    if (personMonths < 12) return 3;
    if (personMonths < 24) return 5;
    if (personMonths < 48) return 7;
    return 10; // Max team size to avoid coordination overhead
  }

  /**
   * Add months to a date
   */
  addMonths(date, months) {
    const result = new Date(date);
    result.setMonth(result.getMonth() + Math.ceil(months));
    return result.toISOString().split('T')[0];
  }

  /**
   * Identify critical path items
   */
  identifyCriticalPath(assessments) {
    const criticalPath = [];

    // High-risk security issues
    if (assessments.dependencyAnalysis) {
      const criticalVulns = assessments.dependencyAnalysis.vulnerabilities
        .filter(v => v.vulnerability.cvss >= 9.0);
      if (criticalVulns.length > 0) {
        criticalPath.push('Critical Security Vulnerabilities');
      }
    }

    // Architecture blockers
    if (assessments.architectureAssessment) {
      const blockers = assessments.architectureAssessment.cloud_readiness.blockers
        .filter(b => b.severity === 'CRITICAL');
      if (blockers.length > 0) {
        criticalPath.push('Architecture Modernization');
      }
    }

    // Database migration
    if (assessments.architectureAssessment &&
        ['HIGH', 'EXTREME'].includes(assessments.architectureAssessment.current_architecture.database_coupling)) {
      criticalPath.push('Database Decoupling');
    }

    // Default critical path items
    if (criticalPath.length === 0) {
      criticalPath.push('Infrastructure Setup', 'Core Migration', 'Testing & Validation');
    }

    return criticalPath;
  }

  /**
   * Create project phases
   */
  createPhases(totalMonths) {
    const weeks = totalMonths * 4.33; // Average weeks per month

    return [
      {
        name: 'Discovery & Planning',
        start_week: 0,
        duration_weeks: Math.ceil(weeks * 0.1),
        dependencies: [],
        deliverables: ['Assessment Report', 'Migration Plan', 'Team Onboarding']
      },
      {
        name: 'Foundation',
        start_week: Math.ceil(weeks * 0.1),
        duration_weeks: Math.ceil(weeks * 0.15),
        dependencies: ['Discovery & Planning'],
        deliverables: ['CI/CD Pipeline', 'Infrastructure Setup', 'Tooling']
      },
      {
        name: 'Core Migration',
        start_week: Math.ceil(weeks * 0.25),
        duration_weeks: Math.ceil(weeks * 0.45),
        dependencies: ['Foundation'],
        deliverables: ['Migrated Services', 'Database Updates', 'API Implementations']
      },
      {
        name: 'Integration & Testing',
        start_week: Math.ceil(weeks * 0.7),
        duration_weeks: Math.ceil(weeks * 0.2),
        dependencies: ['Core Migration'],
        deliverables: ['Integration Tests', 'Performance Tests', 'Security Audit']
      },
      {
        name: 'Deployment & Stabilization',
        start_week: Math.ceil(weeks * 0.9),
        duration_weeks: Math.ceil(weeks * 0.1),
        dependencies: ['Integration & Testing'],
        deliverables: ['Production Deployment', 'Monitoring Setup', 'Documentation']
      }
    ];
  }

  /**
   * Calculate resource requirements
   */
  calculateResources(effort, timeline) {
    const personMonths = effort.adjusted_person_months;
    const durationMonths = this.monthsBetween(timeline.start_date, timeline.end_dates.expected);

    const averageTeamSize = personMonths / durationMonths;

    // Team composition
    const roles = [
      {
        title: 'Tech Lead / Architect',
        level: TeamLevel.PRINCIPAL,
        count: 1,
        months: durationMonths,
        cost: this.options.teamRates.principal * durationMonths
      },
      {
        title: 'Senior Developer',
        level: TeamLevel.SENIOR,
        count: Math.max(1, Math.floor(averageTeamSize * 0.4)),
        months: durationMonths * Math.floor(averageTeamSize * 0.4),
        cost: this.options.teamRates.senior * durationMonths * Math.floor(averageTeamSize * 0.4)
      },
      {
        title: 'Mid-Level Developer',
        level: TeamLevel.MID,
        count: Math.max(1, Math.floor(averageTeamSize * 0.4)),
        months: durationMonths * Math.floor(averageTeamSize * 0.4),
        cost: this.options.teamRates.mid * durationMonths * Math.floor(averageTeamSize * 0.4)
      },
      {
        title: 'QA Engineer',
        level: TeamLevel.MID,
        count: Math.max(1, Math.floor(averageTeamSize * 0.2)),
        months: durationMonths * Math.floor(averageTeamSize * 0.2),
        cost: this.options.teamRates.mid * durationMonths * Math.floor(averageTeamSize * 0.2)
      }
    ];

    const peakTeamSize = roles.reduce((sum, role) => sum + role.count, 0);

    return {
      team_size: {
        average: parseFloat(averageTeamSize.toFixed(1)),
        peak: peakTeamSize
      },
      roles
    };
  }

  /**
   * Calculate months between two dates
   */
  monthsBetween(startDate, endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    return Math.max(1, Math.round((end - start) / (30 * 24 * 60 * 60 * 1000)));
  }

  /**
   * Calculate investment requirements
   */
  calculateInvestment(resources, assessments) {
    // Development cost
    const developmentCost = resources.roles.reduce((sum, role) => sum + role.cost, 0);

    // Infrastructure cost (10-15% of development)
    const infrastructureCost = developmentCost * 0.12;

    // Licensing cost (based on dependencies)
    let licensingCost = 0;
    if (assessments.dependencyAnalysis) {
      const proprietaryCount = assessments.dependencyAnalysis.licenses.summary.proprietary;
      licensingCost = proprietaryCount * 5000; // Estimate $5k per proprietary license
    }

    // Training cost (5-10% of development)
    const trainingCost = developmentCost * 0.075;

    // Opportunity cost (revenue impact during migration)
    const opportunityCost = developmentCost * 0.2;

    const total = developmentCost + infrastructureCost + licensingCost + trainingCost + opportunityCost;

    return {
      development_cost: Math.round(developmentCost),
      infrastructure_cost: Math.round(infrastructureCost),
      licensing_cost: Math.round(licensingCost),
      training_cost: Math.round(trainingCost),
      opportunity_cost: Math.round(opportunityCost),
      total: {
        low: Math.round(total * 0.8),
        expected: Math.round(total),
        high: Math.round(total * 1.3)
      }
    };
  }

  /**
   * Calculate ROI
   */
  calculateROI(investment, assessments) {
    // Estimate annual benefits
    const operationalSavings = investment.total.expected * 0.25; // 25% annual savings
    const maintenanceReduction = investment.total.expected * 0.15; // 15% reduction in maintenance
    const revenueEnablement = investment.total.expected * 0.4; // 40% revenue potential

    const totalAnnualBenefit = operationalSavings + maintenanceReduction + revenueEnablement;

    // Calculate payback period
    const paybackMonths = Math.ceil((investment.total.expected / totalAnnualBenefit) * 12);

    // Calculate NPV (assuming 10% discount rate, 5 years)
    const discountRate = 0.10;
    const years = 5;
    let npv = -investment.total.expected;

    for (let year = 1; year <= years; year++) {
      npv += totalAnnualBenefit / Math.pow(1 + discountRate, year);
    }

    // Calculate IRR (simplified)
    const irr = (totalAnnualBenefit / investment.total.expected - 1) * 100;

    return {
      payback_months: paybackMonths,
      irr: parseFloat(irr.toFixed(2)),
      npv: Math.round(npv),
      benefits: {
        operational_savings: Math.round(operationalSavings),
        maintenance_reduction: Math.round(maintenanceReduction),
        revenue_enablement: Math.round(revenueEnablement)
      }
    };
  }

  /**
   * Identify and quantify risks
   */
  identifyRisks(assessments, estimation) {
    const risks = [];

    // Technical debt risk
    if (assessments.legacyAnalysis) {
      const debtRatio = assessments.legacyAnalysis.technical_debt.debt_ratio;
      if (debtRatio > 5) {
        risks.push({
          description: 'High technical debt may cause unexpected delays',
          probability: 0.6,
          impact_months: 2,
          impact_cost: estimation.resources.roles[0].cost * 2,
          mitigation: 'Allocate dedicated tech debt remediation sprints',
          owner: 'Tech Lead'
        });
      }
    }

    // Documentation risk
    if (assessments.documentationAnalysis) {
      const busFactor = assessments.documentationAnalysis.tribal_knowledge.bus_factor;
      if (busFactor <= 2) {
        risks.push({
          description: 'Critical knowledge concentrated in few people',
          probability: 0.4,
          impact_months: 3,
          impact_cost: estimation.investment.development_cost * 0.2,
          mitigation: 'Implement knowledge transfer sessions and documentation sprints',
          owner: 'Project Manager'
        });
      }
    }

    // Security risk
    if (assessments.dependencyAnalysis) {
      const criticalVulns = assessments.dependencyAnalysis.vulnerabilities
        .filter(v => v.vulnerability.cvss >= 9.0).length;
      if (criticalVulns > 0) {
        risks.push({
          description: `${criticalVulns} critical security vulnerabilities require immediate attention`,
          probability: 0.8,
          impact_months: 1,
          impact_cost: criticalVulns * 50000,
          mitigation: 'Prioritize security patches in first sprint',
          owner: 'Security Lead'
        });
      }
    }

    // Architectural complexity risk
    if (assessments.architectureAssessment) {
      const components = assessments.architectureAssessment.current_architecture.components;
      if (components > 15) {
        risks.push({
          description: 'High architectural complexity increases integration risks',
          probability: 0.5,
          impact_months: 2,
          impact_cost: estimation.investment.development_cost * 0.15,
          mitigation: 'Use incremental migration strategy with extensive testing',
          owner: 'Architect'
        });
      }
    }

    // Resource availability risk
    risks.push({
      description: 'Team member unavailability or turnover',
      probability: 0.3,
      impact_months: 1.5,
      impact_cost: estimation.investment.development_cost * 0.1,
      mitigation: 'Build redundancy in team skills and maintain documentation',
      owner: 'HR / Project Manager'
    });

    return risks;
  }

  /**
   * Get default team rates
   */
  getDefaultRates() {
    return {
      principal: 25000,
      senior: 18000,
      mid: 13000,
      junior: 9000
    };
  }
}

export default ModernizationEffortEstimator;
