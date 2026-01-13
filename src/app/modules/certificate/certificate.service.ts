import httpStatus from 'http-status';
import ApiError from '../../../errors/ApiErrors';
import { Enrollment, Certificate } from '../../../models';
import Course from '../../modules/course/course.model';
import User from '../../modules/auth/auth.model';
import { Types } from 'mongoose';

const getUserCertificates = async (userId: string) => {
    const certificates = await Certificate.find({ user: userId })
        .populate('course', 'title thumbnail category')
        .sort('-issuedAt')
        .lean();

    return certificates;
};

const getCertificateById = async (
    certificateId: string,
    userId: string,
) => {
    const certificate = await Certificate.findById(certificateId)
        .populate('user', 'name email')
        .populate('course', 'title category instructor')
        .lean();

    if (!certificate) {
        throw new ApiError(httpStatus.NOT_FOUND, 'Certificate not found');
    }

    if (certificate.user._id.toString() !== userId) {
        throw new ApiError(httpStatus.FORBIDDEN, 'You can only view your own certificates');
    }

    return certificate;
};

const verifyCertificate = async (certificateNumber: string) => {
    const certificate = await Certificate.findOne({ certificateNumber })
        .populate('user', 'name')
        .populate('course', 'title')
        .lean();

    if (!certificate) {
        return { valid: false, certificate: null };
    }

    return {
        valid: true,
        certificate,
    };
};

const generateCertificate = async (
    enrollmentId: string,
    userId: string,
) => {
    const enrollment = await Enrollment.findById(enrollmentId)
        .populate('course')
        .populate('user');

    if (!enrollment) {
        throw new ApiError(httpStatus.NOT_FOUND, 'Enrollment not found');
    }

    if (enrollment.user._id.toString() !== userId) {
        throw new ApiError(httpStatus.FORBIDDEN, 'This is not your enrollment');
    }

    if (enrollment.progress < 100) {
        throw new ApiError(
            httpStatus.BAD_REQUEST,
            'You must complete the course before getting a certificate',
        );
    }

    const existingCertificate = await Certificate.findOne({
        user: userId,
        course: enrollment.course._id,
    });

    if (existingCertificate) {
        return existingCertificate;
    }

    const course = await Course.findById(enrollment.course._id);
    const user = await User.findById(userId);

    if (!course || !user) {
        throw new ApiError(httpStatus.NOT_FOUND, 'Course or user not found');
    }

    const certificate = await Certificate.create({
        user: new Types.ObjectId(userId),
        course: enrollment.course._id,
        enrollment: enrollment._id,
        courseTitleAtIssue: course.title,
        studentNameAtIssue: user.name,
    });

    return certificate;
};

const autoGenerateCertificate = async (enrollmentId: string) => {
    const enrollment = await Enrollment.findById(enrollmentId);

    if (!enrollment || enrollment.progress < 100) {
        return null;
    }

    const existingCertificate = await Certificate.findOne({
        user: enrollment.user,
        course: enrollment.course,
    });

    if (existingCertificate) {
        return existingCertificate;
    }

    const course = await Course.findById(enrollment.course);
    const user = await User.findById(enrollment.user);

    if (!course || !user) {
        return null;
    }

    const certificate = await Certificate.create({
        user: new Types.ObjectId(enrollment.user.toString()),
        course: new Types.ObjectId(enrollment.course.toString()),
        enrollment: enrollment._id,
        courseTitleAtIssue: course.title,
        studentNameAtIssue: user.name,
    });

    return certificate;
};

export const CertificateService = {
    getUserCertificates,
    getCertificateById,
    verifyCertificate,
    generateCertificate,
    autoGenerateCertificate,
};
