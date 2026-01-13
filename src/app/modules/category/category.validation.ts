import z from 'zod';

const createCategoryZodSchema = z.object({
    body: z.object({
        name: z.string().min(2).max(50),
        description: z.string().max(200).optional(),
        isActive: z.boolean().optional(),
        order: z.number().int().min(0).optional(),
    }),
});

const updateCategoryZodSchema = z.object({
    body: z.object({
        name: z.string().min(2).max(50).optional(),
        description: z.string().max(200).optional(),
        isActive: z.boolean().optional(),
        order: z.number().int().min(0).optional(),
    }),
});

export const CategoryValidation = {
    createCategoryZodSchema,
    updateCategoryZodSchema,
};
