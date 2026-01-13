import express from 'express';
import auth from '../../middlewares/auth';
import { CertificateController } from './certificate.controller';

const router = express.Router();

router.get('/verify/:certificateNumber', CertificateController.verifyCertificate);

router.use(auth());

router.get('/', CertificateController.getUserCertificates);

router.get('/:id', CertificateController.getCertificateById);

router.post('/generate/:enrollmentId', CertificateController.generateCertificate);

export const CertificateRoutes = router;
