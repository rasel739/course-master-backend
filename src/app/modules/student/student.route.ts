import { Router } from 'express';
import auth from '../../middlewares/auth';
import { ENUM_USER_ROLE } from '../../../constants';
import { StudentController } from './student.controller';
import validateRequest from '../../middlewares/validateRequest';
import { StudentValidation } from './student.validation';

const router = Router();

router.use(auth(ENUM_USER_ROLE.STUDENT));

router.get('/dashboard', StudentController.getStudentDashboard);
router.post('/enroll/:courseId', StudentController.enrollCourse);
router.get(
  '/enrollments/:enrollmentId',
  StudentController.getEnrollmentDetails,
);
router.post('/progress', StudentController.markLessonComplete);

// Get assignments and quizzes for a course
router.get('/courses/:courseId/assignments', StudentController.getAssignmentsByCourse);
router.get('/courses/:courseId/quizzes', StudentController.getQuizzesByCourse);

// Get quiz details for taking
router.get('/quizzes/:quizId', StudentController.getQuizById);

router.post(
  '/assignments/:assignmentId/submit',
  validateRequest(StudentValidation.assignmentSubmissionSchema),
  StudentController.submitAssignment,
);
router.post(
  '/quizzes/:quizId/submit',
  validateRequest(StudentValidation.quizSubmissionZodSchema),
  StudentController.submitQuiz,
);

export const StudentRoutes = router;
