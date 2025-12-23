import Stripe from 'stripe';
import httpStatus from 'http-status';
import { Types } from 'mongoose';
import config from '../../../config';
import ApiError from '../../../errors/ApiErrors';
import Course from '../course/course.model';
import Payment from '../../../models/Payment';
import { Enrollment } from '../../../models';
import User from '../auth/auth.model';
import { IPayment, IPaymentIntentResponse } from './payment.type';

const stripe = new Stripe(config.stripe.secret_key);

const createPaymentIntent = async (
    courseIds: string[],
    userId: string,
): Promise<IPaymentIntentResponse> => {
    // Fetch courses and calculate total
    const courses = await Course.find({ _id: { $in: courseIds } }).lean();

    if (courses.length !== courseIds.length) {
        throw new ApiError(httpStatus.NOT_FOUND, 'One or more courses not found');
    }

    // Check if user is already enrolled in any of these courses
    const existingEnrollments = await Enrollment.find({
        user: userId,
        course: { $in: courseIds },
    });

    if (existingEnrollments.length > 0) {
        const enrolledCourseIds = existingEnrollments.map(e => e.course.toString());
        const enrolledCourses = courses.filter(c =>
            enrolledCourseIds.includes(c._id.toString()),
        );
        throw new ApiError(
            httpStatus.BAD_REQUEST,
            `Already enrolled in: ${enrolledCourses.map(c => c.title).join(', ')}`,
        );
    }

    // Calculate total amount (Stripe expects amount in cents)
    const totalAmount = courses.reduce((sum, course) => sum + course.price, 0);
    const amountInCents = Math.round(totalAmount * 100);

    // Get or create Stripe customer
    const user = await User.findById(userId);
    if (!user) {
        throw new ApiError(httpStatus.NOT_FOUND, 'User not found');
    }

    // Create payment intent
    const paymentIntent = await stripe.paymentIntents.create({
        amount: amountInCents,
        currency: 'usd',
        metadata: {
            userId,
            courseIds: courseIds.join(','),
        },
        automatic_payment_methods: {
            enabled: true,
        },
    });

    // Convert string IDs to ObjectIds for MongoDB
    const courseObjectIds = courseIds.map(id => new Types.ObjectId(id));

    // Create pending payment record
    await Payment.create({
        user: new Types.ObjectId(userId),
        courses: courseObjectIds,
        stripePaymentIntentId: paymentIntent.id,
        amount: amountInCents,
        currency: 'usd',
        status: 'pending',
    });


    return {
        clientSecret: paymentIntent.client_secret!,
        paymentIntentId: paymentIntent.id,
        amount: amountInCents,
        currency: 'usd',
    };
};

const handleWebhook = async (
    payload: Buffer,
    signature: string,
): Promise<void> => {
    let event: Stripe.Event;

    try {
        event = stripe.webhooks.constructEvent(
            payload,
            signature,
            config.stripe.webhook_secret,
        );
    } catch (err) {
        throw new ApiError(httpStatus.BAD_REQUEST, 'Webhook signature verification failed');
    }

    switch (event.type) {
        case 'payment_intent.succeeded': {
            const paymentIntent = event.data.object as Stripe.PaymentIntent;
            await handlePaymentSuccess(paymentIntent);
            break;
        }
        case 'payment_intent.payment_failed': {
            const paymentIntent = event.data.object as Stripe.PaymentIntent;
            await handlePaymentFailure(paymentIntent);
            break;
        }
        default:
            // Unhandled event type
            break;
    }
};

const handlePaymentSuccess = async (
    paymentIntent: Stripe.PaymentIntent,
): Promise<void> => {
    const payment = await Payment.findOne({
        stripePaymentIntentId: paymentIntent.id,
    });

    if (!payment) {
        console.error(`Payment not found for intent: ${paymentIntent.id}`);
        return;
    }

    // Update payment status
    payment.status = 'succeeded';
    payment.paymentMethod = paymentIntent.payment_method as string;
    await payment.save();

    // Get course IDs from metadata or payment record
    const courseIds = payment.courses.map(c => c.toString());
    const userId = payment.user.toString();

    // Create enrollments for each course
    for (const courseId of courseIds) {
        const existingEnrollment = await Enrollment.findOne({
            user: userId,
            course: courseId,
        });

        if (!existingEnrollment) {
            await Enrollment.create({
                user: userId,
                course: courseId,
            });

            // Update course enrollment count
            await Course.findByIdAndUpdate(courseId, {
                $inc: { totalEnrollments: 1 },
            });

            // Update user's enrolled courses
            await User.findByIdAndUpdate(userId, {
                $addToSet: { enrolledCourses: courseId },
            });
        }
    }
};

const handlePaymentFailure = async (
    paymentIntent: Stripe.PaymentIntent,
): Promise<void> => {
    const payment = await Payment.findOne({
        stripePaymentIntentId: paymentIntent.id,
    });

    if (payment) {
        payment.status = 'failed';
        await payment.save();
    }
};

const getPaymentHistory = async (userId: string): Promise<IPayment[]> => {
    const payments = await Payment.find({ user: userId })
        .populate('courses', 'title thumbnail price')
        .sort('-createdAt')
        .lean();

    return payments;
};

const verifyPaymentStatus = async (
    paymentIntentId: string,
    userId: string,
): Promise<{ status: string; enrolled: boolean }> => {
    const payment = await Payment.findOne({
        stripePaymentIntentId: paymentIntentId,
        user: userId,
    });

    if (!payment) {
        throw new ApiError(httpStatus.NOT_FOUND, 'Payment not found');
    }

    // Check if enrollments were created
    const enrollments = await Enrollment.find({
        user: userId,
        course: { $in: payment.courses },
    });

    return {
        status: payment.status,
        enrolled: enrollments.length === payment.courses.length,
    };
};

export const PaymentService = {
    createPaymentIntent,
    handleWebhook,
    getPaymentHistory,
    verifyPaymentStatus,
};
