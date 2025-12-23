import mongoose, { Model, Schema } from 'mongoose';
import { IPayment } from '../app/modules/payment/payment.type';


const paymentSchema = new Schema<IPayment>(
    {
        user: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        courses: [
            {
                type: Schema.Types.ObjectId,
                ref: 'Course',
                required: true,
            },
        ],
        stripePaymentIntentId: {
            type: String,
            required: true,
            unique: true,
        },
        stripeCustomerId: {
            type: String,
        },
        amount: {
            type: Number,
            required: true,
        },
        currency: {
            type: String,
            required: true,
            default: 'usd',
        },
        status: {
            type: String,
            enum: ['pending', 'succeeded', 'failed', 'refunded'],
            default: 'pending',
        },
        paymentMethod: {
            type: String,
        },
        receiptUrl: {
            type: String,
        },
    },
    {
        timestamps: true,
    },
);

paymentSchema.index({ user: 1 });
paymentSchema.index({ stripePaymentIntentId: 1 });
paymentSchema.index({ status: 1 });

const Payment: Model<IPayment> = mongoose.model<IPayment>(
    'Payment',
    paymentSchema,
);

export default Payment;
