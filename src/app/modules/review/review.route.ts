import express from 'express';
import auth from '../../middlewares/auth';
import validateRequest from '../../middlewares/validateRequest';
import { ReviewController } from './review.controller';
import { ReviewValidation } from './review.validation';

const router = express.Router();

router.get('/courses/:courseId', ReviewController.getCourseReviews);

router.use(auth());

router.post(
    '/courses/:courseId',
    validateRequest(ReviewValidation.submitReviewSchema),
    ReviewController.submitReview,
);

router.put(
    '/:reviewId/vote',
    validateRequest(ReviewValidation.voteReviewSchema),
    ReviewController.voteReview,
);

router.delete('/:reviewId', ReviewController.deleteReview);

export const ReviewRoutes = router;
