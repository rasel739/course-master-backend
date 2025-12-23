import mongoose from 'mongoose';
import httpStatus from 'http-status';
import { Conversation, Message } from '../../../models';
import User from '../auth/auth.model';
import ApiError from '../../../errors/ApiErrors';
import {
    ICreateConversation,
    ISendMessage,
    IConversationWithDetails,
    IMessageWithSender,
} from './chat.type';

const createConversation = async (
    userId: string,
    data: ICreateConversation,
): Promise<IConversationWithDetails> => {
    const { participantId, courseId, initialMessage } = data;

    // Validate participant exists and is a valid user
    const participant = await User.findById(participantId);
    if (!participant) {
        throw new ApiError(httpStatus.NOT_FOUND, 'Participant not found');
    }

    // Prevent self-conversation
    if (userId === participantId) {
        throw new ApiError(httpStatus.BAD_REQUEST, 'Cannot start a conversation with yourself');
    }

    // Check if conversation already exists between these users
    const existingConversation = await Conversation.findOne({
        participants: { $all: [userId, participantId] },
        ...(courseId && { course: courseId }),
    });

    if (existingConversation) {
        // Return existing conversation with details
        return getConversationById(existingConversation._id.toString(), userId);
    }

    // Create new conversation
    const conversation = new Conversation({
        participants: [userId, participantId],
        ...(courseId && { course: courseId }),
    });
    await conversation.save();

    // If initial message provided, create it
    if (initialMessage) {
        const message = await Message.create({
            conversation: conversation._id,
            sender: userId,
            content: initialMessage,
        });

        // Update conversation with last message
        conversation.lastMessage = message._id as mongoose.Types.ObjectId;
        conversation.lastMessageAt = message.createdAt;
        await conversation.save();
    }

    return getConversationById(conversation._id.toString(), userId);
};

const getConversations = async (userId: string): Promise<IConversationWithDetails[]> => {
    const conversations = await Conversation.find({
        participants: userId,
    })
        .populate('participants', 'name email avatar role')
        .populate('course', 'title')
        .populate('lastMessage', 'content sender createdAt')
        .sort({ lastMessageAt: -1, createdAt: -1 })
        .lean();

    // Add unread count for each conversation
    const conversationsWithUnread = await Promise.all(
        conversations.map(async (conv) => {
            const unreadCount = await Message.countDocuments({
                conversation: conv._id,
                sender: { $ne: userId },
                isRead: false,
            });

            return {
                ...conv,
                unreadCount,
            } as unknown as IConversationWithDetails;
        }),
    );

    return conversationsWithUnread;
};

const getConversationById = async (
    conversationId: string,
    userId: string,
): Promise<IConversationWithDetails> => {
    const conversation = await Conversation.findOne({
        _id: conversationId,
        participants: userId,
    })
        .populate('participants', 'name email avatar role')
        .populate('course', 'title')
        .populate('lastMessage', 'content sender createdAt')
        .lean();

    if (!conversation) {
        throw new ApiError(httpStatus.NOT_FOUND, 'Conversation not found');
    }

    const unreadCount = await Message.countDocuments({
        conversation: conversationId,
        sender: { $ne: userId },
        isRead: false,
    });

    return {
        ...conversation,
        unreadCount,
    } as unknown as IConversationWithDetails;
};

const getMessages = async (
    conversationId: string,
    userId: string,
    page: number = 1,
    limit: number = 50,
): Promise<{ messages: IMessageWithSender[]; pagination: { currentPage: number; totalPages: number; totalMessages: number } }> => {
    // Verify user is part of the conversation
    const conversation = await Conversation.findOne({
        _id: conversationId,
        participants: userId,
    });

    if (!conversation) {
        throw new ApiError(httpStatus.NOT_FOUND, 'Conversation not found');
    }

    const skip = (page - 1) * limit;
    const totalMessages = await Message.countDocuments({ conversation: conversationId });
    const totalPages = Math.ceil(totalMessages / limit);

    const messages = await Message.find({ conversation: conversationId })
        .populate('sender', 'name avatar')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean();

    // Reverse to show oldest first in the batch
    messages.reverse();

    return {
        messages: messages as unknown as IMessageWithSender[],
        pagination: {
            currentPage: page,
            totalPages,
            totalMessages,
        },
    };
};

const sendMessage = async (
    conversationId: string,
    userId: string,
    data: ISendMessage,
): Promise<IMessageWithSender> => {
    // Verify user is part of the conversation
    const conversation = await Conversation.findOne({
        _id: conversationId,
        participants: userId,
    });

    if (!conversation) {
        throw new ApiError(httpStatus.NOT_FOUND, 'Conversation not found');
    }

    const message = await Message.create({
        conversation: conversationId,
        sender: userId,
        content: data.content,
    });

    // Update conversation's last message
    conversation.lastMessage = message._id as mongoose.Types.ObjectId;
    conversation.lastMessageAt = message.createdAt;
    await conversation.save();

    // Populate and return
    const populatedMessage = await Message.findById(message._id)
        .populate('sender', 'name avatar')
        .lean();

    return populatedMessage as unknown as IMessageWithSender;
};

const markMessageAsRead = async (messageId: string, userId: string): Promise<void> => {
    const message = await Message.findById(messageId).populate('conversation');

    if (!message) {
        throw new ApiError(httpStatus.NOT_FOUND, 'Message not found');
    }

    // Verify user is part of the conversation and is not the sender
    const conversation = await Conversation.findOne({
        _id: message.conversation,
        participants: userId,
    });

    if (!conversation) {
        throw new ApiError(httpStatus.NOT_FOUND, 'Conversation not found');
    }

    // Only mark as read if not the sender
    if (message.sender.toString() !== userId) {
        message.isRead = true;
        await message.save();
    }
};

const markConversationAsRead = async (conversationId: string, userId: string): Promise<void> => {
    // Verify user is part of the conversation
    const conversation = await Conversation.findOne({
        _id: conversationId,
        participants: userId,
    });

    if (!conversation) {
        throw new ApiError(httpStatus.NOT_FOUND, 'Conversation not found');
    }

    // Mark all messages from other users as read
    await Message.updateMany(
        {
            conversation: conversationId,
            sender: { $ne: userId },
            isRead: false,
        },
        { isRead: true },
    );
};

const getUnreadCount = async (userId: string): Promise<number> => {
    // Get all conversations for the user
    const conversations = await Conversation.find({ participants: userId }).select('_id');
    const conversationIds = conversations.map((c) => c._id);

    // Count unread messages in all conversations
    const unreadCount = await Message.countDocuments({
        conversation: { $in: conversationIds },
        sender: { $ne: userId },
        isRead: false,
    });

    return unreadCount;
};

const getInstructors = async (): Promise<Array<{ _id: string; name: string; email: string; avatar?: string }>> => {
    const instructors = await User.find({ role: 'admin' })
        .select('name email avatar')
        .lean();

    return instructors.map((i) => ({
        _id: i._id.toString(),
        name: i.name,
        email: i.email,
        ...(i.avatar && { avatar: i.avatar }),
    }));
};

const getStudents = async (): Promise<Array<{ _id: string; name: string; email: string; avatar?: string }>> => {
    const students = await User.find({ role: 'student' })
        .select('name email avatar')
        .lean();

    return students.map((s) => ({
        _id: s._id.toString(),
        name: s.name,
        email: s.email,
        ...(s.avatar && { avatar: s.avatar }),
    }));
};

export const ChatService = {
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
