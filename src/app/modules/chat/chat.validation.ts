import { z } from 'zod';

export const createConversationSchema = z.object({
    body: z.object({
        participantId: z
            .string()
            .min(1, 'Participant ID is required'),
        courseId: z.string().optional(),
        initialMessage: z.string().max(5000, 'Message cannot exceed 5000 characters').optional(),
    }),
});

export const sendMessageSchema = z.object({
    body: z.object({
        content: z
            .string()
            .min(1, 'Message content is required')
            .max(5000, 'Message cannot exceed 5000 characters'),
    }),
    params: z.object({
        conversationId: z.string().min(1, 'Conversation ID is required'),
    }),
});

export const getConversationSchema = z.object({
    params: z.object({
        conversationId: z.string().min(1, 'Conversation ID is required'),
    }),
});

export const markAsReadSchema = z.object({
    params: z.object({
        messageId: z.string().min(1, 'Message ID is required'),
    }),
});

export const getMessagesQuerySchema = z.object({
    params: z.object({
        conversationId: z.string().min(1, 'Conversation ID is required'),
    }),
    query: z.object({
        page: z.string().optional().default('1'),
        limit: z.string().optional().default('50'),
    }),
});
