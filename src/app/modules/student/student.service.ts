import httpStatus from 'http-status';
import ApiError from '../../../errors/ApiErrors';
import Course from '../course/course.model';
import { Enrollment } from '../../../models';
import User from '../auth/auth.model';
import {
  ICompletedLesson,
  IEnrollment,
  IMarkLessonCompleteInput,
  ISubmission,
  ISubmitAssignmentInput,
  IAssignment,
  IQuiz,
} from '../../../types';
import { Types } from 'mongoose';
import Assignment from '../../../models/Assignment';
import Quiz from '../../../models/Quiz';
import { ISubmitQuizResponse } from './student.type';
import { ICourse } from '../course/course.type';

const enrollCourse = async (
  courseId: string,
  userId: string,
): Promise<IEnrollment> => {
  const course = await Course.findById(courseId).lean();

  if (!course) {
    throw new ApiError(httpStatus.NOT_FOUND, 'Course not found');
  }

  const existingEnrollment = await Enrollment.findOne({
    user: userId,
    course: courseId,
  });

  if (existingEnrollment) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      'Already enrolled in this course',
    );
  }

  const enrollment = await Enrollment.create({
    user: userId,
    course: courseId,
  });

  course.totalEnrollments += 1;

  await User.findByIdAndUpdate(userId, {
    $push: { enrolledCourses: courseId },
  });

  return enrollment;
};

const getStudentDashboard = async (
  userId: string,
): Promise<{ enrollments: IEnrollment[]; totalCourses: number }> => {
  const enrollments = await Enrollment.find({ user: userId })
    .populate('course', 'title thumbnail instructor category totalDuration')
    .sort('-enrolledAt')
    .lean();

  return {
    enrollments,
    totalCourses: enrollments.length,
  };
};

const getEnrollmentDetails = async (
  enrollmentId: string,
  userId: string,
): Promise<IEnrollment> => {
  const enrollment = await Enrollment.findOne({
    _id: enrollmentId,
    user: userId,
  })
    .populate('course')
    .lean();

  if (!enrollment) {
    throw new ApiError(httpStatus.NOT_FOUND, 'Enrollment not found');
  }

  return enrollment;
};

const markLessonComplete = async (
  payload: IMarkLessonCompleteInput,
  userId: string,
): Promise<{ progress: number; completedLessons: number }> => {
  const { enrollmentId, moduleId, lessonId } = payload;
  const enrollment = await Enrollment.findOne({
    _id: enrollmentId,
    user: userId,
  }).populate('course');

  if (!enrollment) {
    throw new ApiError(httpStatus.NOT_FOUND, 'Enrollment not found');
  }

  const moduleObjectId = new Types.ObjectId(moduleId);
  const lessonObjectId = new Types.ObjectId(lessonId);

  const alreadyCompleted = enrollment.completedLessons.some(
    cl =>
      cl.moduleId.equals(moduleObjectId) && cl.lessonId.equals(lessonObjectId),
  );

  if (!alreadyCompleted) {
    enrollment.completedLessons.push({
      moduleId: moduleObjectId,
      lessonId: lessonObjectId,
      completedAt: new Date(),
    });

    // Cast to ICourse since we populated the course
    const course = enrollment.course as unknown as ICourse;
    const totalLessons = course.modules.reduce(
      (sum, module) => sum + module.lessons.length,
      0,
    );

    enrollment.progress = Math.round(
      (enrollment.completedLessons.length / totalLessons) * 100,
    );

    // Update lastAccessedAt timestamp
    enrollment.lastAccessedAt = new Date();

    // Save the updated enrollment to database
    await enrollment.save();
  }

  return {
    progress: enrollment.progress,
    completedLessons: enrollment.completedLessons.length,
  };
};

const submitAssignment = async (
  payload: ISubmitAssignmentInput,
  assignmentId: string,
  userId: string,
) => {
  const assignment = await Assignment.findById(assignmentId);

  if (!assignment) {
    throw new ApiError(httpStatus.NOT_FOUND, 'Assignment not found');
  }

  const existingSubmission = assignment.submissions.find(
    sub => sub.user.toString() === userId.toString(),
  );

  if (existingSubmission) {
    existingSubmission.submissionType = payload.submissionType;
    existingSubmission.content = payload.content;
    existingSubmission.submittedAt = new Date();
  } else {
    assignment.submissions.push({
      user: new Types.ObjectId(userId),
      submissionType: payload.submissionType,
      content: payload.content,
      submittedAt: new Date(),
      _id: new Types.ObjectId(),
    });
  }

  // Save the assignment with the new/updated submission
  await assignment.save();

  return {
    message: 'Assignment submitted successfully',
  };
};

const submitQuiz = async (
  quizId: string,
  answers: number[],
  userId: string,
): Promise<ISubmitQuizResponse> => {
  const quiz = await Quiz.findById(quizId);

  if (!quiz) {
    throw new ApiError(httpStatus.NOT_FOUND, 'Quiz not found');
  }

  let correctAnswers = 0;
  quiz.questions.forEach((question, index) => {
    if (question.correctAnswer === answers[index]) {
      correctAnswers++;
    }
  });

  const score = Math.round((correctAnswers / quiz.questions.length) * 100);

  quiz.attempts.push({
    user: new Types.ObjectId(userId),
    answers,
    score,
    _id: new Types.ObjectId(),
    attemptedAt: new Date(),
  });

  // Save the quiz with the new attempt
  await quiz.save();

  return {
    score,
    correctAnswers,
    totalQuestions: quiz.questions.length,
  };
};

// Get assignments for a course the student is enrolled in
const getAssignmentsByCourse = async (
  courseId: string,
  userId: string,
): Promise<IAssignment[]> => {
  // Verify student is enrolled in this course
  const enrollment = await Enrollment.findOne({
    user: userId,
    course: courseId,
  });

  if (!enrollment) {
    throw new ApiError(httpStatus.FORBIDDEN, 'You are not enrolled in this course');
  }

  const assignments = await Assignment.find({ course: courseId })
    .select('_id title description module course createdAt')
    .sort('-createdAt')
    .lean();

  // Add user's submission status to each assignment
  const assignmentsWithStatus = await Promise.all(
    assignments.map(async (assignment) => {
      const fullAssignment = await Assignment.findById(assignment._id);
      const userSubmission = fullAssignment?.submissions.find(
        (sub) => sub.user.toString() === userId
      );
      return {
        ...assignment,
        hasSubmitted: !!userSubmission,
        userSubmission: userSubmission || null,
      };
    })
  );

  return assignmentsWithStatus as unknown as IAssignment[];
};

// Get quizzes for a course the student is enrolled in
const getQuizzesByCourse = async (
  courseId: string,
  userId: string,
): Promise<IQuiz[]> => {
  // Verify student is enrolled in this course
  const enrollment = await Enrollment.findOne({
    user: userId,
    course: courseId,
  });

  if (!enrollment) {
    throw new ApiError(httpStatus.FORBIDDEN, 'You are not enrolled in this course');
  }

  const quizzes = await Quiz.find({ course: courseId })
    .select('_id title questions module course createdAt')
    .sort('-createdAt')
    .lean();

  // Add user's attempt status to each quiz
  const quizzesWithStatus = await Promise.all(
    quizzes.map(async (quiz) => {
      const fullQuiz = await Quiz.findById(quiz._id);
      const userAttempts = fullQuiz?.attempts.filter(
        (attempt) => attempt.user.toString() === userId
      ) || [];
      const bestAttempt = userAttempts.length > 0
        ? userAttempts.reduce((best, current) =>
          current.score > best.score ? current : best
        )
        : null;
      return {
        ...quiz,
        questionCount: quiz.questions?.length || 0,
        questions: undefined, // Don't expose answers
        hasAttempted: userAttempts.length > 0,
        attemptCount: userAttempts.length,
        bestScore: bestAttempt?.score || null,
      };
    })
  );

  return quizzesWithStatus as unknown as IQuiz[];
};

// Get a specific quiz with questions for taking (without correct answers)
const getQuizById = async (
  quizId: string,
  userId: string,
): Promise<{
  _id: string;
  title: string;
  questions: { question: string; options: string[] }[];
  module: string;
  course: string;
}> => {
  const quiz = await Quiz.findById(quizId);

  if (!quiz) {
    throw new ApiError(httpStatus.NOT_FOUND, 'Quiz not found');
  }

  // Verify student is enrolled in this course
  const enrollment = await Enrollment.findOne({
    user: userId,
    course: quiz.course,
  });

  if (!enrollment) {
    throw new ApiError(httpStatus.FORBIDDEN, 'You are not enrolled in this course');
  }

  // Return quiz with questions but without correct answers
  return {
    _id: quiz._id.toString(),
    title: quiz.title,
    questions: quiz.questions.map(q => ({
      question: q.question,
      options: q.options,
    })),
    module: quiz.module?.toString() || '',
    course: quiz.course.toString(),
  };
};

export const StudentService = {
  enrollCourse,
  getStudentDashboard,
  getEnrollmentDetails,
  markLessonComplete,
  submitAssignment,
  submitQuiz,
  getAssignmentsByCourse,
  getQuizzesByCourse,
  getQuizById,
};
