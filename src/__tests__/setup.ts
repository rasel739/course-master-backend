import { vi, beforeAll, afterAll, afterEach } from 'vitest';

// Mock environment variables for testing
process.env.NODE_ENV = 'test';
process.env.PORT = '5001';
process.env.DATABASE_URL = 'mongodb://localhost:27017/course-master-test';
process.env.JWT_SECRET = 'test-jwt-secret';
process.env.JWT_REFRESH_SECRET = 'test-jwt-refresh-secret';
process.env.JWT_EXPIRES_IN = '1h';
process.env.JWT_REFRESH_EXPIRES_IN = '7d';
process.env.REDIS_URL = 'redis://localhost:6379';
process.env.ALLOWED_ORIGINS = 'http://localhost:3000';
process.env.ADMIN_REGISTRATION_KEY = 'test-admin-key';

// Mock Redis client
vi.mock('../config/redis', () => ({
    connectRedis: vi.fn().mockResolvedValue(undefined),
    redisClient: {
        get: vi.fn().mockResolvedValue(null),
        set: vi.fn().mockResolvedValue('OK'),
        del: vi.fn().mockResolvedValue(1),
        setEx: vi.fn().mockResolvedValue('OK'),
        quit: vi.fn().mockResolvedValue(undefined),
        isOpen: true,
    },
}));

// Mock email service
vi.mock('../utils/email.utils', () => ({
    initEmailService: vi.fn(),
    sendEmail: vi.fn().mockResolvedValue(true),
}));

// Mock Stripe
vi.mock('stripe', () => {
    return {
        default: vi.fn().mockImplementation(() => ({
            checkout: {
                sessions: {
                    create: vi.fn().mockResolvedValue({ id: 'test_session_id', url: 'https://checkout.stripe.com/test' }),
                },
            },
            webhooks: {
                constructEvent: vi.fn(),
            },
        })),
    };
});

// Global test hooks
beforeAll(() => {
    console.log('🧪 Starting test suite...');
});

afterEach(() => {
    vi.clearAllMocks();
});

afterAll(() => {
    console.log('🧪 Test suite completed.');
});
