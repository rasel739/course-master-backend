import { Server as SocketServer, Socket } from 'socket.io';
import { Server } from 'http';
import jwt from 'jsonwebtoken';
import config from '../config';
import { Message, Conversation, Call } from '../models';
import mongoose from 'mongoose';

interface SocketUser {
    id: string;
    socketId: string;
}

interface JwtPayload {
    userId: string;
    role: string;
}

interface CallData {
    conversationId: string;
    calleeId: string;
    type: 'audio' | 'video';
}

interface CallSignal {
    callId: string;
    signal: RTCSessionDescriptionInit | RTCIceCandidateInit;
}

// Store connected users
const connectedUsers: Map<string, SocketUser> = new Map();

// Store active calls
const activeCalls: Map<string, { callId: string; callerId: string; calleeId: string }> = new Map();

export const initializeSocket = (server: Server): SocketServer => {
    const io = new SocketServer(server, {
        cors: {
            origin: config.allowed_origins,
            credentials: true,
        },
        pingTimeout: 60000,
    });

    // Authentication middleware
    io.use((socket, next) => {
        const token = socket.handshake.auth.token;

        if (!token) {
            return next(new Error('Authentication error: No token provided'));
        }

        try {
            const decoded = jwt.verify(token, config.jwt.secret as string) as JwtPayload;
            socket.data.userId = decoded.userId;
            socket.data.role = decoded.role;
            next();
        } catch {
            next(new Error('Authentication error: Invalid token'));
        }
    });

    io.on('connection', (socket: Socket) => {
        const userId = socket.data.userId;
        console.log(`User connected: ${userId}`);

        // Store user connection
        connectedUsers.set(userId, {
            id: userId,
            socketId: socket.id,
        });

        // Join personal room for direct notifications
        socket.join(`user:${userId}`);

        // Handle joining a conversation room
        socket.on('join_conversation', async (conversationId: string) => {
            try {
                // Verify user is part of this conversation
                const conversation = await Conversation.findOne({
                    _id: conversationId,
                    participants: userId,
                });

                if (conversation) {
                    socket.join(`conversation:${conversationId}`);
                    console.log(`User ${userId} joined conversation ${conversationId}`);
                }
            } catch (error) {
                console.error('Error joining conversation:', error);
            }
        });

        // Handle leaving a conversation room
        socket.on('leave_conversation', (conversationId: string) => {
            socket.leave(`conversation:${conversationId}`);
            console.log(`User ${userId} left conversation ${conversationId}`);
        });

        // Handle sending a message
        socket.on(
            'send_message',
            async (data: { conversationId: string; content: string }, callback) => {
                try {
                    const { conversationId, content } = data;

                    // Verify user is part of this conversation
                    const conversation = await Conversation.findOne({
                        _id: conversationId,
                        participants: userId,
                    });

                    if (!conversation) {
                        return callback({ error: 'Conversation not found' });
                    }

                    // Create message
                    const message = await Message.create({
                        conversation: conversationId,
                        sender: userId,
                        content: content.trim(),
                    });

                    // Update conversation's last message
                    conversation.lastMessage = message._id as mongoose.Types.ObjectId;
                    conversation.lastMessageAt = message.createdAt;
                    await conversation.save();

                    // Populate sender info
                    const populatedMessage = await Message.findById(message._id)
                        .populate('sender', 'name avatar')
                        .lean();

                    // Emit to all users in the conversation
                    io.to(`conversation:${conversationId}`).emit('new_message', populatedMessage);

                    // Notify other participants who may not be in the room
                    conversation.participants.forEach((participantId) => {
                        if (participantId.toString() !== userId) {
                            io.to(`user:${participantId.toString()}`).emit('message_notification', {
                                conversationId,
                                message: populatedMessage,
                            });
                        }
                    });

                    callback({ success: true, message: populatedMessage });
                } catch (error) {
                    console.error('Error sending message:', error);
                    callback({ error: 'Failed to send message' });
                }
            },
        );

        // Handle typing indicator
        socket.on('typing_start', (conversationId: string) => {
            socket.to(`conversation:${conversationId}`).emit('user_typing', {
                conversationId,
                userId,
            });
        });

        socket.on('typing_stop', (conversationId: string) => {
            socket.to(`conversation:${conversationId}`).emit('user_stopped_typing', {
                conversationId,
                userId,
            });
        });

        // Handle mark as read
        socket.on('mark_read', async (conversationId: string) => {
            try {
                await Message.updateMany(
                    {
                        conversation: conversationId,
                        sender: { $ne: userId },
                        isRead: false,
                    },
                    { isRead: true },
                );

                // Notify other users that messages were read
                socket.to(`conversation:${conversationId}`).emit('messages_read', {
                    conversationId,
                    readBy: userId,
                });
            } catch (error) {
                console.error('Error marking messages as read:', error);
            }
        });

        // ==================== WebRTC Call Signaling ====================

        // Initiate a call
        socket.on('initiate_call', async (data: CallData, callback) => {
            try {
                const { conversationId, calleeId, type } = data;

                // Verify caller is part of conversation
                const conversation = await Conversation.findOne({
                    _id: conversationId,
                    participants: { $all: [userId, calleeId] },
                });

                if (!conversation) {
                    return callback({ error: 'Invalid conversation' });
                }

                // Check if callee is online
                const calleeSocket = connectedUsers.get(calleeId);
                if (!calleeSocket) {
                    return callback({ error: 'User is offline' });
                }

                // Create call record
                const call = await Call.create({
                    caller: userId,
                    callee: calleeId,
                    conversation: conversationId,
                    type,
                    status: 'ringing',
                });

                // Store active call
                activeCalls.set(call._id.toString(), {
                    callId: call._id.toString(),
                    callerId: userId,
                    calleeId,
                });

                // Notify callee of incoming call
                io.to(`user:${calleeId}`).emit('incoming_call', {
                    callId: call._id.toString(),
                    callerId: userId,
                    callerName: socket.data.userName || 'Unknown',
                    conversationId,
                    type,
                });

                callback({ success: true, callId: call._id.toString() });
            } catch (error) {
                console.error('Error initiating call:', error);
                callback({ error: 'Failed to initiate call' });
            }
        });

        // Accept a call
        socket.on('accept_call', async (callId: string, callback) => {
            try {
                const call = await Call.findById(callId);
                if (!call || call.callee.toString() !== userId) {
                    return callback({ error: 'Call not found' });
                }

                call.status = 'ongoing';
                call.startedAt = new Date();
                await call.save();

                // Notify caller that call was accepted
                io.to(`user:${call.caller.toString()}`).emit('call_accepted', {
                    callId,
                });

                callback({ success: true });
            } catch (error) {
                console.error('Error accepting call:', error);
                callback({ error: 'Failed to accept call' });
            }
        });

        // Reject a call
        socket.on('reject_call', async (callId: string, callback) => {
            try {
                const call = await Call.findById(callId);
                if (!call) {
                    return callback({ error: 'Call not found' });
                }

                call.status = 'rejected';
                call.endedAt = new Date();
                await call.save();

                // Remove from active calls
                activeCalls.delete(callId);

                // Notify caller that call was rejected
                io.to(`user:${call.caller.toString()}`).emit('call_rejected', {
                    callId,
                });

                callback({ success: true });
            } catch (error) {
                console.error('Error rejecting call:', error);
                callback({ error: 'Failed to reject call' });
            }
        });

        // End a call
        socket.on('end_call', async (callId: string, callback) => {
            try {
                const call = await Call.findById(callId);
                if (!call) {
                    return callback({ error: 'Call not found' });
                }

                const endedAt = new Date();
                call.status = 'ended';
                call.endedAt = endedAt;

                // Calculate duration
                if (call.startedAt) {
                    call.duration = Math.round((endedAt.getTime() - call.startedAt.getTime()) / 1000);
                }
                await call.save();

                // Remove from active calls
                activeCalls.delete(callId);

                // Determine who to notify
                const otherUserId =
                    call.caller.toString() === userId
                        ? call.callee.toString()
                        : call.caller.toString();

                io.to(`user:${otherUserId}`).emit('call_ended', {
                    callId,
                    duration: call.duration,
                });

                callback({ success: true });
            } catch (error) {
                console.error('Error ending call:', error);
                callback({ error: 'Failed to end call' });
            }
        });

        // WebRTC SDP Offer
        socket.on('call_offer', async (data: CallSignal) => {
            try {
                const activeCall = activeCalls.get(data.callId);
                if (!activeCall) return;

                const targetUserId =
                    activeCall.callerId === userId ? activeCall.calleeId : activeCall.callerId;

                io.to(`user:${targetUserId}`).emit('call_offer', {
                    callId: data.callId,
                    signal: data.signal,
                });
            } catch (error) {
                console.error('Error sending offer:', error);
            }
        });

        // WebRTC SDP Answer
        socket.on('call_answer', async (data: CallSignal) => {
            try {
                const activeCall = activeCalls.get(data.callId);
                if (!activeCall) return;

                const targetUserId =
                    activeCall.callerId === userId ? activeCall.calleeId : activeCall.callerId;

                io.to(`user:${targetUserId}`).emit('call_answer', {
                    callId: data.callId,
                    signal: data.signal,
                });
            } catch (error) {
                console.error('Error sending answer:', error);
            }
        });

        // WebRTC ICE Candidate
        socket.on('ice_candidate', async (data: CallSignal) => {
            try {
                const activeCall = activeCalls.get(data.callId);
                if (!activeCall) return;

                const targetUserId =
                    activeCall.callerId === userId ? activeCall.calleeId : activeCall.callerId;

                io.to(`user:${targetUserId}`).emit('ice_candidate', {
                    callId: data.callId,
                    candidate: data.signal,
                });
            } catch (error) {
                console.error('Error sending ICE candidate:', error);
            }
        });

        // Handle disconnect
        socket.on('disconnect', async () => {
            console.log(`User disconnected: ${userId}`);
            connectedUsers.delete(userId);

            // End any active calls for this user
            for (const [callId, callData] of activeCalls.entries()) {
                if (callData.callerId === userId || callData.calleeId === userId) {
                    try {
                        const call = await Call.findById(callId);
                        if (call && call.status !== 'ended') {
                            call.status = 'ended';
                            call.endedAt = new Date();
                            if (call.startedAt) {
                                call.duration = Math.round((call.endedAt.getTime() - call.startedAt.getTime()) / 1000);
                            }
                            await call.save();

                            const otherUserId =
                                callData.callerId === userId ? callData.calleeId : callData.callerId;
                            io.to(`user:${otherUserId}`).emit('call_ended', {
                                callId,
                                reason: 'disconnected',
                            });
                        }
                        activeCalls.delete(callId);
                    } catch (error) {
                        console.error('Error ending call on disconnect:', error);
                    }
                }
            }
        });
    });

    return io;
};

export const getConnectedUsers = (): Map<string, SocketUser> => connectedUsers;
export const getActiveCalls = (): Map<string, { callId: string; callerId: string; calleeId: string }> => activeCalls;

