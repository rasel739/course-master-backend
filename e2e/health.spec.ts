import { test, expect } from '@playwright/test';

test.describe('Health Endpoint E2E Tests', () => {
    test('should return success from health check', async ({ request }) => {
        const response = await request.get('/helth');

        expect(response.ok()).toBeTruthy();
        expect(response.status()).toBe(200);

        const body = await response.json();
        expect(body.success).toBe(true);
        expect(body.message).toBe('Server is running');
        expect(body.timestamp).toBeDefined();
    });

    test('should return 404 for non-existent route', async ({ request }) => {
        const response = await request.get('/api/v1/non-existent-route');

        expect(response.status()).toBe(404);

        const body = await response.json();
        expect(body.success).toBe(false);
        expect(body.message).toBe('Not Found');
    });

    test('should include security headers', async ({ request }) => {
        const response = await request.get('/helth');

        expect(response.headers()['x-content-type-options']).toBe('nosniff');
        expect(response.headers()['x-xss-protection']).toBeDefined();
    });
});
