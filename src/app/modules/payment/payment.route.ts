import { Router } from 'express';
import express from 'express';
import auth from '../../middlewares/auth';
import { ENUM_USER_ROLE } from '../../../constants';
import { PaymentController } from './payment.controller';
import validateRequest from '../../middlewares/validateRequest';
import { PaymentValidation } from './payment.validation';

const router = Router();

router.post(
    '/webhook',
    express.raw({ type: 'application/json' }),
    PaymentController.handleWebhook,
);

router.use(auth(ENUM_USER_ROLE.STUDENT));

router.post(
    '/create-payment-intent',
    validateRequest(PaymentValidation.createPaymentIntentSchema),
    PaymentController.createPaymentIntent,
);

router.get('/history', PaymentController.getPaymentHistory);

router.get('/verify/:paymentIntentId', PaymentController.verifyPaymentStatus);

export const PaymentRoutes = router;
