import { z } from 'zod';

export const submitReviewSchema = z.object({
    body: z.object({
        rating: z
            .number()
            .int('Rating must be an integer')
            .min(1, 'Rating must be at least 1')
            .max(5, 'Rating cannot exceed 5'),
        content: z
            .string()
            .min(10, 'Review must be at least 10 characters')
            .max(2000, 'Review cannot exceed 2000 characters'),
    }),
});

export const voteReviewSchema = z.object({
    body: z.object({
        voteType: z.enum(['helpful', 'notHelpful'], {
            message: 'Vote type must be either "helpful" or "notHelpful"',
        }),
    }),
});

export const ReviewValidation = {
    submitReviewSchema,
    voteReviewSchema,
};
