import httpStatus from 'http-status';
import { Request, Response } from 'express';
import catchAsync from '../../../shared/catchAsync';
import { ChatService } from './chat.service';
import sendResponse from '../../../shared/sendResponse';
import { IConversationWithDetails, IMessageWithSender } from './chat.type';

const createConversation = catchAsync(async (req: Request, res: Response) => {
    const { userId } = req.user as { userId: string };
    const result = await ChatService.createConversation(userId, req.body);

    sendResponse<IConversationWithDetails>(res, {
        statusCode: httpStatus.CREATED,
        success: true,
        message: 'Conversation created successfully',
        data: result,
    });
});

const getConversations = catchAsync(async (req: Request, res: Response) => {
    const { userId } = req.user as { userId: string };
    const result = await ChatService.getConversations(userId);

    sendResponse<IConversationWithDetails[]>(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: 'Conversations retrieved successfully',
        data: result,
    });
});

const getConversationById = catchAsync(async (req: Request, res: Response) => {
    const { userId } = req.user as { userId: string };
    const conversationId = req.params.conversationId as string;
    const result = await ChatService.getConversationById(conversationId, userId);

    sendResponse<IConversationWithDetails>(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: 'Conversation retrieved successfully',
        data: result,
    });
});

const getMessages = catchAsync(async (req: Request, res: Response) => {
    const { userId } = req.user as { userId: string };
    const conversationId = req.params.conversationId as string;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;

    const result = await ChatService.getMessages(conversationId, userId, page, limit);

    sendResponse<{ messages: IMessageWithSender[]; pagination: { currentPage: number; totalPages: number; totalMessages: number } }>(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: 'Messages retrieved successfully',
        data: result,
    });
});

const sendMessage = catchAsync(async (req: Request, res: Response) => {
    const { userId } = req.user as { userId: string };
    const conversationId = req.params.conversationId as string;
    const result = await ChatService.sendMessage(conversationId, userId, req.body);

    sendResponse<IMessageWithSender>(res, {
        statusCode: httpStatus.CREATED,
        success: true,
        message: 'Message sent successfully',
        data: result,
    });
});

const markMessageAsRead = catchAsync(async (req: Request, res: Response) => {
    const { userId } = req.user as { userId: string };
    const messageId = req.params.messageId as string;
    await ChatService.markMessageAsRead(messageId, userId);

    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: 'Message marked as read',
    });
});

const markConversationAsRead = catchAsync(async (req: Request, res: Response) => {
    const { userId } = req.user as { userId: string };
    const conversationId = req.params.conversationId as string;
    await ChatService.markConversationAsRead(conversationId, userId);

    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: 'Conversation marked as read',
    });
});

const getUnreadCount = catchAsync(async (req: Request, res: Response) => {
    const { userId } = req.user as { userId: string };
    const count = await ChatService.getUnreadCount(userId);

    sendResponse<{ unreadCount: number }>(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: 'Unread count retrieved successfully',
        data: { unreadCount: count },
    });
});

const getInstructors = catchAsync(async (req: Request, res: Response) => {
    const result = await ChatService.getInstructors();

    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: 'Instructors retrieved successfully',
        data: result,
    });
});

const getStudents = catchAsync(async (req: Request, res: Response) => {
    const result = await ChatService.getStudents();

    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: 'Students retrieved successfully',
        data: result,
    });
});

export const ChatController = {
    createConversation,
    getConversations,
    getConversationById,
    getMessages,
    sendMessage,
    markMessageAsRead,
    markConversationAsRead,
    getUnreadCount,
    getInstructors,
    getStudents,
};
