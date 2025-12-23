import mongoose, { Model, Schema, Document, Types } from 'mongoose';

export interface ICertificate extends Document {
    user: Types.ObjectId;
    course: Types.ObjectId;
    enrollment: Types.ObjectId;
    certificateNumber: string;
    issuedAt: Date;
    courseTitleAtIssue: string;
    studentNameAtIssue: string;
    createdAt: Date;
    updatedAt: Date;
}

// Generate unique certificate number
const generateCertificateNumber = (): string => {
    const prefix = 'CERT';
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `${prefix}-${timestamp}-${random}`;
};

const certificateSchema = new Schema<ICertificate>(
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
        enrollment: {
            type: Schema.Types.ObjectId,
            ref: 'Enrollment',
            required: true,
        },
        certificateNumber: {
            type: String,
            unique: true,
            default: generateCertificateNumber,
        },
        issuedAt: {
            type: Date,
            default: Date.now,
        },
        courseTitleAtIssue: {
            type: String,
            required: true,
        },
        studentNameAtIssue: {
            type: String,
            required: true,
        },
    },
    {
        timestamps: true,
    },
);

// Ensure one certificate per user per course
certificateSchema.index({ user: 1, course: 1 }, { unique: true });
certificateSchema.index({ certificateNumber: 1 }, { unique: true });

const Certificate: Model<ICertificate> = mongoose.model<ICertificate>('Certificate', certificateSchema);

export default Certificate;
