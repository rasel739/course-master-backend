import { Request, Response } from 'express';
import httpStatus from 'http-status';
import catchAsync from '../../../shared/catchAsync';
import sendResponse from '../../../shared/sendResponse';
import { CertificateService } from './certificate.service';

const getUserCertificates = catchAsync(async (req: Request, res: Response) => {
    const { userId } = req.user as { userId: string };

    const result = await CertificateService.getUserCertificates(userId);

    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        data: result,
    });
});

const getCertificateById = catchAsync(async (req: Request, res: Response) => {
    const certificateId = req.params.id as string;
    const { userId } = req.user as { userId: string };

    const result = await CertificateService.getCertificateById(certificateId, userId);

    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        data: result,
    });
});

const verifyCertificate = catchAsync(async (req: Request, res: Response) => {
    const certificateNumber = req.params.certificateNumber as string;

    const result = await CertificateService.verifyCertificate(certificateNumber);

    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        data: result,
    });
});

const generateCertificate = catchAsync(async (req: Request, res: Response) => {
    const enrollmentId = req.params.enrollmentId as string;
    const { userId } = req.user as { userId: string };

    const result = await CertificateService.generateCertificate(enrollmentId, userId);

    sendResponse(res, {
        statusCode: httpStatus.CREATED,
        message: 'Certificate generated successfully',
        success: true,
        data: result,
    });
});

export const CertificateController = {
    getUserCertificates,
    getCertificateById,
    verifyCertificate,
    generateCertificate,
};
