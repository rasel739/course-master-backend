import mongoose, { Model, Schema, Document } from 'mongoose';

export interface ICall extends Document {
    caller: mongoose.Types.ObjectId;
    callee: mongoose.Types.ObjectId;
    conversation: mongoose.Types.ObjectId;
    type: 'audio' | 'video';
    status: 'initiated' | 'ringing' | 'ongoing' | 'ended' | 'rejected' | 'missed';
    startedAt?: Date;
    endedAt?: Date;
    duration?: number;
    createdAt: Date;
    updatedAt: Date;
}

const callSchema = new Schema<ICall>(
    {
        caller: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'Caller is required'],
        },
        callee: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'Callee is required'],
        },
        conversation: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Conversation',
            required: [true, 'Conversation is required'],
        },
        type: {
            type: String,
            enum: ['audio', 'video'],
            required: [true, 'Call type is required'],
        },
        status: {
            type: String,
            enum: ['initiated', 'ringing', 'ongoing', 'ended', 'rejected', 'missed'],
            default: 'initiated',
        },
        startedAt: {
            type: Date,
            default: null,
        },
        endedAt: {
            type: Date,
            default: null,
        },
        duration: {
            type: Number,
            default: null,
        },
    },
    {
        timestamps: true,
        toJSON: { virtuals: true },
        toObject: { virtuals: true },
    }
);

// Indexes for efficient queries
callSchema.index({ caller: 1, createdAt: -1 });
callSchema.index({ callee: 1, createdAt: -1 });
callSchema.index({ conversation: 1 });
callSchema.index({ status: 1 });

const Call: Model<ICall> = mongoose.model<ICall>('Call', callSchema);

export default Call;
