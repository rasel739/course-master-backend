import httpStatus from 'http-status';
import { Request, Response } from 'express';
import catchAsync from '../../../shared/catchAsync';
import { PaymentService } from './payment.service';
import sendResponse from '../../../shared/sendResponse';
import { IPaymentIntentResponse, IPayment } from './payment.type';

const createPaymentIntent = catchAsync(async (req: Request, res: Response) => {
    const { courseIds } = req.body;
    const { userId } = req.user as { userId: string };

    const result = await PaymentService.createPaymentIntent(courseIds, userId);

    sendResponse<IPaymentIntentResponse>(res, {
        statusCode: httpStatus.OK,
        message: 'Payment intent created successfully',
        success: true,
        data: result,
    });
});

const handleWebhook = catchAsync(async (req: Request, res: Response) => {
    const signature = req.headers['stripe-signature'] as string;
    const payload = req.body as Buffer;

    await PaymentService.handleWebhook(payload, signature);

    res.status(httpStatus.OK).json({ received: true });
});

const getPaymentHistory = catchAsync(async (req: Request, res: Response) => {
    const { userId } = req.user as { userId: string };

    const result = await PaymentService.getPaymentHistory(userId);

    sendResponse<IPayment[]>(res, {
        statusCode: httpStatus.OK,
        success: true,
        data: result,
    });
});

const verifyPaymentStatus = catchAsync(async (req: Request, res: Response) => {
    const paymentIntentId = req.params.paymentIntentId as string;
    const { userId } = req.user as { userId: string };

    const result = await PaymentService.verifyPaymentStatus(
        paymentIntentId,
        userId,
    );


    sendResponse<{ status: string; enrolled: boolean }>(res, {
        statusCode: httpStatus.OK,
        success: true,
        data: result,
    });
});

export const PaymentController = {
    createPaymentIntent,
    handleWebhook,
    getPaymentHistory,
    verifyPaymentStatus,
};
