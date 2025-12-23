import express from 'express';
import auth from '../../middlewares/auth';
import validateRequest from '../../middlewares/validateRequest';
import { ReviewController } from './review.controller';
import { ReviewValidation } from './review.validation';

const router = express.Router();

// Public route - get course reviews (no auth required)
router.get('/courses/:courseId', ReviewController.getCourseReviews);

// Protected routes - require authentication
router.use(auth());

// Submit a review for a course
router.post(
    '/courses/:courseId',
    validateRequest(ReviewValidation.submitReviewSchema),
    ReviewController.submitReview,
);

// Vote on a review
router.put(
    '/:reviewId/vote',
    validateRequest(ReviewValidation.voteReviewSchema),
    ReviewController.voteReview,
);

// Delete a review (own review or admin)
router.delete('/:reviewId', ReviewController.deleteReview);

export const ReviewRoutes = router;
