import { Router } from 'express';
import auth from '../../middlewares/auth';
import validateRequest from '../../middlewares/validateRequest';
import { ChatController } from './chat.controller';
import { ENUM_USER_ROLE } from '../../../constants';
import {
    createConversationSchema,
    sendMessageSchema,
    getConversationSchema,
    markAsReadSchema,
    getMessagesQuerySchema,
} from './chat.validation';

const router = Router();

// All routes require authentication
router.use(auth(ENUM_USER_ROLE.ADMIN, ENUM_USER_ROLE.STUDENT));

// Get all instructors (for starting new conversations)
router.get('/instructors', ChatController.getInstructors);

// Get all students (for admin starting new conversations)
router.get('/students', ChatController.getStudents);

// Get unread message count
router.get('/unread-count', ChatController.getUnreadCount);

// Conversation routes
router.post(
    '/conversations',
    validateRequest(createConversationSchema),
    ChatController.createConversation,
);

router.get('/conversations', ChatController.getConversations);

router.get(
    '/conversations/:conversationId',
    validateRequest(getConversationSchema),
    ChatController.getConversationById,
);

// Message routes
router.get(
    '/conversations/:conversationId/messages',
    validateRequest(getMessagesQuerySchema),
    ChatController.getMessages,
);

router.post(
    '/conversations/:conversationId/messages',
    validateRequest(sendMessageSchema),
    ChatController.sendMessage,
);

// Mark as read
router.put(
    '/conversations/:conversationId/read',
    validateRequest(getConversationSchema),
    ChatController.markConversationAsRead,
);

router.put(
    '/messages/:messageId/read',
    validateRequest(markAsReadSchema),
    ChatController.markMessageAsRead,
);

export const ChatRoutes = router;
