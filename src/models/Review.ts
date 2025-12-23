import mongoose, { Model, Schema, Document, Types } from 'mongoose';

export interface IReview extends Document {
    user: Types.ObjectId;
    course: Types.ObjectId;
    rating: number;
    content: string;
    helpful: number;
    notHelpful: number;
    helpfulVoters: Types.ObjectId[];
    notHelpfulVoters: Types.ObjectId[];
    createdAt: Date;
    updatedAt: Date;
}

const reviewSchema = new Schema<IReview>(
    {
        user: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        course: {
            type: Schema.Types.ObjectId,
            ref: 'Course',
            required: true,
        },
        rating: {
            type: Number,
            required: [true, 'Rating is required'],
            min: [1, 'Rating must be at least 1'],
            max: [5, 'Rating cannot exceed 5'],
        },
        content: {
            type: String,
            required: [true, 'Review content is required'],
            minlength: [10, 'Review must be at least 10 characters'],
            maxlength: [2000, 'Review cannot exceed 2000 characters'],
        },
        helpful: {
            type: Number,
            default: 0,
        },
        notHelpful: {
            type: Number,
            default: 0,
        },
        helpfulVoters: [{
            type: Schema.Types.ObjectId,
            ref: 'User',
        }],
        notHelpfulVoters: [{
            type: Schema.Types.ObjectId,
            ref: 'User',
        }],
    },
    {
        timestamps: true,
    },
);

// Ensure one review per user per course
reviewSchema.index({ user: 1, course: 1 }, { unique: true });
reviewSchema.index({ course: 1, createdAt: -1 });

const Review: Model<IReview> = mongoose.model<IReview>('Review', reviewSchema);

export default Review;
