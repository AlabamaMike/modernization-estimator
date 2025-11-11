/**
 * Test setup and configuration
 */

// Mock data for testing
export const mockRepository = {
  path: './tests/fixtures/sample-repo',
  files: [
    { path: 'index.js', relativePath: 'index.js', size: 1024, modified: new Date() },
    { path: 'utils.js', relativePath: 'utils.js', size: 512, modified: new Date() }
  ]
};

export const mockLegacyAnalysis = {
  summary: {
    total_files: 100,
    total_loc: 50000,
    analysis_duration_seconds: 60
  },
  languages: [
    { name: 'JavaScript', version: 'ES6', loc: 30000, file_count: 60, percentage: 60 },
    { name: 'TypeScript', version: '4.0', loc: 20000, file_count: 40, percentage: 40 }
  ],
  complexity: {
    average: 5.2,
    median: 4,
    p95: 12,
    high_complexity_files: []
  },
  technical_debt: {
    total_hours: 500,
    debt_ratio: 5,
    by_category: []
  },
  recommendations: []
};

// Test utilities
export function createMockFile(name, content) {
  return {
    path: name,
    relativePath: name,
    size: content.length,
    modified: new Date(),
    content
  };
}

export function expectValidSchema(obj, schema) {
  // Basic schema validation helper
  for (const key in schema) {
    expect(obj).toHaveProperty(key);
  }
}
