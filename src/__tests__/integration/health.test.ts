import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../../app';

describe('API Integration Tests', () => {
    describe('Health Endpoint', () => {
        it('should return 200 OK from health check', async () => {
            const response = await request(app).get('/helth');

            expect(response.status).toBe(200);
            expect(response.body).toHaveProperty('success', true);
            expect(response.body).toHaveProperty('message', 'Server is running');
            expect(response.body).toHaveProperty('timestamp');
        });
    });

    describe('Not Found Handler', () => {
        it('should return 404 for unknown routes', async () => {
            const response = await request(app).get('/api/v1/unknown-route');

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('success', false);
            expect(response.body).toHaveProperty('message', 'Not Found');
        });
    });

    describe('Auth Endpoints - Validation', () => {
        it('should reject registration with invalid email', async () => {
            const response = await request(app)
                .post('/api/v1/auth/register')
                .send({
                    name: 'Test User',
                    email: 'invalid-email',
                    password: 'password123',
                });

            expect(response.status).toBe(400);
        });

        it('should reject registration with missing fields', async () => {
            const response = await request(app)
                .post('/api/v1/auth/register')
                .send({
                    email: 'test@example.com',
                });

            expect(response.status).toBe(400);
        });

        it('should reject login with missing credentials', async () => {
            const response = await request(app)
                .post('/api/v1/auth/login')
                .send({});

            expect(response.status).toBe(400);
        });
    });

    describe('CORS Headers', () => {
        it('should include CORS headers in response', async () => {
            const response = await request(app)
                .get('/helth')
                .set('Origin', 'http://localhost:3000');

            expect(response.headers).toHaveProperty('access-control-allow-credentials');
        });
    });

    describe('Security Headers', () => {
        it('should include security headers from helmet', async () => {
            const response = await request(app).get('/helth');

            // Helmet adds various security headers
            expect(response.headers).toHaveProperty('x-content-type-options');
            expect(response.headers['x-content-type-options']).toBe('nosniff');
        });
    });
});
