import express from 'express';
import auth from '../../middlewares/auth';
import { CertificateController } from './certificate.controller';

const router = express.Router();

// Public route - verify certificate
router.get('/verify/:certificateNumber', CertificateController.verifyCertificate);

// Protected routes - require authentication
router.use(auth());

// Get user's certificates
router.get('/', CertificateController.getUserCertificates);

// Get specific certificate
router.get('/:id', CertificateController.getCertificateById);

// Generate certificate for completed course
router.post('/generate/:enrollmentId', CertificateController.generateCertificate);

export const CertificateRoutes = router;
