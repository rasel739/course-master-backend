import { test, expect } from '@playwright/test';

test.describe('Authentication API E2E Tests', () => {
    const testUser = {
        name: 'E2E Test User',
        email: `e2e-test-${Date.now()}@example.com`,
        password: 'TestPassword123!',
    };

    test.describe('Registration', () => {
        test('should reject registration with invalid email', async ({ request }) => {
            const response = await request.post('/api/v1/auth/register', {
                data: {
                    name: testUser.name,
                    email: 'invalid-email',
                    password: testUser.password,
                },
            });

            expect(response.status()).toBe(400);
        });

        test('should reject registration with missing name', async ({ request }) => {
            const response = await request.post('/api/v1/auth/register', {
                data: {
                    email: testUser.email,
                    password: testUser.password,
                },
            });

            expect(response.status()).toBe(400);
        });

        test('should reject registration with short password', async ({ request }) => {
            const response = await request.post('/api/v1/auth/register', {
                data: {
                    name: testUser.name,
                    email: testUser.email,
                    password: '123', // Too short
                },
            });

            expect(response.status()).toBe(400);
        });
    });

    test.describe('Login', () => {
        test('should reject login with missing email', async ({ request }) => {
            const response = await request.post('/api/v1/auth/login', {
                data: {
                    password: testUser.password,
                },
            });

            expect(response.status()).toBe(400);
        });

        test('should reject login with missing password', async ({ request }) => {
            const response = await request.post('/api/v1/auth/login', {
                data: {
                    email: testUser.email,
                },
            });

            expect(response.status()).toBe(400);
        });

        test('should reject login with invalid credentials', async ({ request }) => {
            const response = await request.post('/api/v1/auth/login', {
                data: {
                    email: 'nonexistent@example.com',
                    password: 'WrongPassword123!',
                },
            });

            expect(response.status()).toBe(401);
        });
    });

    test.describe('Protected Routes', () => {
        test('should reject access to /me without token', async ({ request }) => {
            const response = await request.get('/api/v1/auth/me');

            expect(response.status()).toBe(401);
        });

        test('should reject access with invalid token', async ({ request }) => {
            const response = await request.get('/api/v1/auth/me', {
                headers: {
                    Authorization: 'Bearer invalid-token',
                },
            });

            expect(response.status()).toBe(401);
        });
    });

    test.describe('Refresh Token', () => {
        test('should reject refresh without token cookie', async ({ request }) => {
            const response = await request.post('/api/v1/auth/refresh-token');

            expect(response.status()).toBe(401);
        });
    });
});
