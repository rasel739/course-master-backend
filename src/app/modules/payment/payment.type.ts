import { Types, Document } from 'mongoose';
import { IUser } from '../auth/auth.type';
import { ICourse } from '../course/course.type';


export type PaymentStatus = 'pending' | 'succeeded' | 'failed' | 'refunded';

export interface IPayment extends Document {
    _id: Types.ObjectId;
    user: Types.ObjectId | IUser;
    courses: Types.ObjectId[] | ICourse[];
    stripePaymentIntentId: string;
    stripeCustomerId?: string;
    amount: number;
    currency: string;
    status: PaymentStatus;
    paymentMethod?: string;
    receiptUrl?: string;
    createdAt: Date;
    updatedAt: Date;
}

export interface ICreatePaymentIntentInput {
    courseIds: string[];
}

export interface IPaymentIntentResponse {
    clientSecret: string;
    paymentIntentId: string;
    amount: number;
    currency: string;
}
