import { Router } from 'express';
import { AuthRoutes } from '../modules/auth/auth.route';
import { CourseRoutes } from '../modules/course/course.route';
import { StudentRoutes } from '../modules/student/student.route';
import { AdminRoutes } from '../modules/admin/admin.route';
import { PaymentRoutes } from '../modules/payment/payment.route';
import { ChatRoutes } from '../modules/chat/chat.route';
import { ReviewRoutes } from '../modules/review/review.route';
import { CertificateRoutes } from '../modules/certificate/certificate.route';
import { CategoryRoutes } from '../modules/category/category.route';

const router = Router();

const moduleRoutes = [
  {
    path: '/auth',
    route: AuthRoutes,
  },
  {
    path: '/course',
    route: CourseRoutes,
  },
  {
    path: '/students',
    route: StudentRoutes,
  },
  {
    path: '/admin',
    route: AdminRoutes,
  },
  {
    path: '/payment',
    route: PaymentRoutes,
  },
  {
    path: '/chat',
    route: ChatRoutes,
  },
  {
    path: '/reviews',
    route: ReviewRoutes,
  },
  {
    path: '/certificates',
    route: CertificateRoutes,
  },
  {
    path: '/category',
    route: CategoryRoutes,
  },
];

moduleRoutes.forEach(route => router.use(route.path, route.route));
export default router;

