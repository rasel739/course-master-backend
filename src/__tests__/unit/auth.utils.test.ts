import { describe, it, expect, vi, beforeEach } from 'vitest';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { jwtUtils } from '../../utils/jwt.utils';

describe('Auth Utilities', () => {
    describe('Password Hashing', () => {
        it('should hash password correctly', async () => {
            const password = 'testPassword123';
            const saltRounds = 10;

            const hashedPassword = await bcrypt.hash(password, saltRounds);

            expect(hashedPassword).toBeDefined();
            expect(hashedPassword).not.toBe(password);
            expect(hashedPassword.length).toBeGreaterThan(0);
        });

        it('should verify correct password', async () => {
            const password = 'testPassword123';
            const hashedPassword = await bcrypt.hash(password, 10);

            const isMatch = await bcrypt.compare(password, hashedPassword);

            expect(isMatch).toBe(true);
        });

        it('should reject incorrect password', async () => {
            const password = 'testPassword123';
            const wrongPassword = 'wrongPassword';
            const hashedPassword = await bcrypt.hash(password, 10);

            const isMatch = await bcrypt.compare(wrongPassword, hashedPassword);

            expect(isMatch).toBe(false);
        });
    });

    describe('JWT Utilities', () => {
        const secret = 'test-secret';
        const payload = { userId: '123', role: 'student' };

        it('should create a valid JWT token', () => {
            const token = jwtUtils.createToken(payload, secret, '1h');

            expect(token).toBeDefined();
            expect(typeof token).toBe('string');
            expect(token.split('.')).toHaveLength(3);
        });

        it('should verify a valid token', () => {
            const token = jwtUtils.createToken(payload, secret, '1h');
            const decoded = jwtUtils.verifyToken(token, secret);

            expect(decoded).toBeDefined();
            expect(decoded.userId).toBe(payload.userId);
            expect(decoded.role).toBe(payload.role);
        });

        it('should throw error for invalid token', () => {
            const invalidToken = 'invalid.token.here';

            expect(() => jwtUtils.verifyToken(invalidToken, secret)).toThrow();
        });

        it('should throw error for expired token', () => {
            // Create an already expired token
            const expiredToken = jwt.sign(payload, secret, { expiresIn: '-1s' });

            expect(() => jwtUtils.verifyToken(expiredToken, secret)).toThrow();
        });
    });

    describe('Email Validation', () => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        it('should validate correct email format', () => {
            const validEmails = [
                'test@example.com',
                'user.name@domain.org',
                'user+tag@example.co.uk',
            ];

            validEmails.forEach(email => {
                expect(emailRegex.test(email)).toBe(true);
            });
        });

        it('should reject invalid email format', () => {
            const invalidEmails = [
                'invalid-email',
                '@domain.com',
                'user@',
                'user name@domain.com',
            ];

            invalidEmails.forEach(email => {
                expect(emailRegex.test(email)).toBe(false);
            });
        });
    });
});
