import { Request, Response } from 'express';
import httpStatus from 'http-status';
import catchAsync from '../../../shared/catchAsync';
import sendResponse from '../../../shared/sendResponse';
import { ReviewService } from './review.service';

const submitReview = catchAsync(async (req: Request, res: Response) => {
    const courseId = req.params.courseId as string;
    const { userId } = req.user as { userId: string };

    const result = await ReviewService.submitReview(courseId, userId, req.body);

    sendResponse(res, {
        statusCode: httpStatus.CREATED,
        message: 'Review submitted successfully',
        success: true,
        data: result,
    });
});

const getCourseReviews = catchAsync(async (req: Request, res: Response) => {
    const courseId = req.params.courseId as string;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;

    const result = await ReviewService.getCourseReviews(courseId, page, limit);

    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        data: result,
    });
});

const voteReview = catchAsync(async (req: Request, res: Response) => {
    const reviewId = req.params.reviewId as string;
    const { userId } = req.user as { userId: string };
    const { voteType } = req.body as { voteType: 'helpful' | 'notHelpful' };

    const result = await ReviewService.voteReview(reviewId, userId, voteType);

    sendResponse(res, {
        statusCode: httpStatus.OK,
        message: 'Vote recorded successfully',
        success: true,
        data: result,
    });
});

const deleteReview = catchAsync(async (req: Request, res: Response) => {
    const reviewId = req.params.reviewId as string;
    const { userId, role } = req.user as { userId: string; role: string };

    await ReviewService.deleteReview(reviewId, userId, role === 'admin');

    sendResponse(res, {
        statusCode: httpStatus.OK,
        message: 'Review deleted successfully',
        success: true,
        data: null,
    });
});

export const ReviewController = {
    submitReview,
    getCourseReviews,
    voteReview,
    deleteReview,
};
