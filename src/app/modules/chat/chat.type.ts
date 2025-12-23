import mongoose from 'mongoose';

export interface ICreateConversation {
    participantId: string;
    courseId?: string;
    initialMessage?: string;
}

export interface ISendMessage {
    content: string;
}

export interface IConversationWithDetails {
    _id: mongoose.Types.ObjectId;
    participants: Array<{
        _id: mongoose.Types.ObjectId;
        name: string;
        email: string;
        avatar?: string;
        role: 'student' | 'admin';
    }>;
    course?: {
        _id: mongoose.Types.ObjectId;
        title: string;
    };
    lastMessage?: {
        _id: mongoose.Types.ObjectId;
        content: string;
        sender: mongoose.Types.ObjectId;
        createdAt: Date;
    };
    lastMessageAt?: Date;
    unreadCount?: number;
    createdAt: Date;
    updatedAt: Date;
}

export interface IMessageWithSender {
    _id: mongoose.Types.ObjectId;
    conversation: mongoose.Types.ObjectId;
    sender: {
        _id: mongoose.Types.ObjectId;
        name: string;
        avatar?: string;
    };
    content: string;
    isRead: boolean;
    createdAt: Date;
    updatedAt: Date;
}
