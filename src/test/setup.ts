import { config } from 'dotenv';

// Load environment variables for testing
config({ path: '.env.test' });

// Global test setup
beforeAll(() => {
  // Set test environment
  process.env.NODE_ENV = 'test';
  process.env.MONGODB_URI =
    process.env.MONGODB_URI || 'mongodb://localhost:27017/membership-test';
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-key';
  process.env.JWT_EXPIRATION = process.env.JWT_EXPIRATION || '1h';
  process.env.PORT = process.env.PORT || '3001';
  process.env.BCRYPT_ROUNDS = process.env.BCRYPT_ROUNDS || '10';
});

// Global test teardown
afterAll(() => {
  // Cleanup if needed
});

// Mock console methods to reduce noise in tests
global.console = {
  ...console,
  log: jest.fn(),
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
};
