import httpStatus from 'http-status';
import ApiError from '../../../errors/ApiErrors';
import { Enrollment, Review } from '../../../models';
import Course from '../../modules/course/course.model';
import { Types } from 'mongoose';

// Submit a review for a course
const submitReview = async (
    courseId: string,
    userId: string,
    data: { rating: number; content: string },
) => {
    // Verify course exists
    const course = await Course.findById(courseId);
    if (!course) {
        throw new ApiError(httpStatus.NOT_FOUND, 'Course not found');
    }

    // Verify user is enrolled in this course
    const enrollment = await Enrollment.findOne({
        user: userId,
        course: courseId,
    });

    if (!enrollment) {
        throw new ApiError(httpStatus.FORBIDDEN, 'You must be enrolled in this course to review it');
    }

    // Check if user already reviewed this course
    const existingReview = await Review.findOne({
        user: userId,
        course: courseId,
    });

    if (existingReview) {
        // Update existing review
        existingReview.rating = data.rating;
        existingReview.content = data.content;
        await existingReview.save();
        await updateCourseRating(courseId);
        return existingReview;
    }

    // Create new review
    const review = await Review.create({
        user: new Types.ObjectId(userId),
        course: new Types.ObjectId(courseId),
        rating: data.rating,
        content: data.content,
    });

    await updateCourseRating(courseId);
    return review;
};

// Get reviews for a course
const getCourseReviews = async (
    courseId: string,
    page: number = 1,
    limit: number = 10,
) => {
    const skip = (page - 1) * limit;

    const reviews = await Review.find({ course: courseId })
        .populate('user', 'name avatar')
        .sort('-createdAt')
        .skip(skip)
        .limit(limit)
        .lean();

    const totalReviews = await Review.countDocuments({ course: courseId });
    const totalPages = Math.ceil(totalReviews / limit);

    // Calculate average rating
    const ratingAgg = await Review.aggregate([
        { $match: { course: new Types.ObjectId(courseId) } },
        { $group: { _id: null, avgRating: { $avg: '$rating' } } },
    ]);
    const averageRating = ratingAgg.length > 0 ? Math.round(ratingAgg[0].avgRating * 10) / 10 : 0;

    // Get rating breakdown
    const breakdownAgg = await Review.aggregate([
        { $match: { course: new Types.ObjectId(courseId) } },
        { $group: { _id: '$rating', count: { $sum: 1 } } },
    ]);

    const ratingBreakdown = [5, 4, 3, 2, 1].map((stars) => ({
        stars,
        count: breakdownAgg.find((b) => b._id === stars)?.count || 0,
    }));

    return {
        reviews,
        pagination: { currentPage: page, totalPages, totalReviews },
        averageRating,
        ratingBreakdown,
    };
};

// Vote on a review (helpful / not helpful)
const voteReview = async (
    reviewId: string,
    userId: string,
    voteType: 'helpful' | 'notHelpful',
) => {
    const review = await Review.findById(reviewId);

    if (!review) {
        throw new ApiError(httpStatus.NOT_FOUND, 'Review not found');
    }

    // Check if user is the review author
    if (review.user.toString() === userId) {
        throw new ApiError(httpStatus.BAD_REQUEST, 'You cannot vote on your own review');
    }

    const userObjectId = new Types.ObjectId(userId);
    const hasVotedHelpful = review.helpfulVoters.some((v) => v.equals(userObjectId));
    const hasVotedNotHelpful = review.notHelpfulVoters.some((v) => v.equals(userObjectId));

    if (voteType === 'helpful') {
        if (hasVotedHelpful) {
            // Remove helpful vote
            review.helpfulVoters = review.helpfulVoters.filter((v) => !v.equals(userObjectId));
            review.helpful = Math.max(0, review.helpful - 1);
        } else {
            // Add helpful vote, remove not helpful if exists
            if (hasVotedNotHelpful) {
                review.notHelpfulVoters = review.notHelpfulVoters.filter((v) => !v.equals(userObjectId));
                review.notHelpful = Math.max(0, review.notHelpful - 1);
            }
            review.helpfulVoters.push(userObjectId);
            review.helpful += 1;
        }
    } else {
        if (hasVotedNotHelpful) {
            // Remove not helpful vote
            review.notHelpfulVoters = review.notHelpfulVoters.filter((v) => !v.equals(userObjectId));
            review.notHelpful = Math.max(0, review.notHelpful - 1);
        } else {
            // Add not helpful vote, remove helpful if exists
            if (hasVotedHelpful) {
                review.helpfulVoters = review.helpfulVoters.filter((v) => !v.equals(userObjectId));
                review.helpful = Math.max(0, review.helpful - 1);
            }
            review.notHelpfulVoters.push(userObjectId);
            review.notHelpful += 1;
        }
    }

    await review.save();
    return review;
};

// Delete a review (admin or review author)
const deleteReview = async (
    reviewId: string,
    userId: string,
    isAdmin: boolean = false,
): Promise<void> => {
    const review = await Review.findById(reviewId);

    if (!review) {
        throw new ApiError(httpStatus.NOT_FOUND, 'Review not found');
    }

    // Only allow deletion by review author or admin
    if (!isAdmin && review.user.toString() !== userId) {
        throw new ApiError(httpStatus.FORBIDDEN, 'You can only delete your own reviews');
    }

    const courseId = review.course.toString();
    await Review.findByIdAndDelete(reviewId);
    await updateCourseRating(courseId);
};

// Helper function to update course average rating
const updateCourseRating = async (courseId: string): Promise<void> => {
    const ratingAgg = await Review.aggregate([
        { $match: { course: new Types.ObjectId(courseId) } },
        {
            $group: {
                _id: null,
                avgRating: { $avg: '$rating' },
                totalReviews: { $sum: 1 },
            },
        },
    ]);

    const avgRating = ratingAgg.length > 0 ? Math.round(ratingAgg[0].avgRating * 10) / 10 : 0;
    const totalReviews = ratingAgg.length > 0 ? ratingAgg[0].totalReviews : 0;

    await Course.findByIdAndUpdate(courseId, {
        averageRating: avgRating,
        totalReviews: totalReviews,
    });
};

export const ReviewService = {
    submitReview,
    getCourseReviews,
    voteReview,
    deleteReview,
};
