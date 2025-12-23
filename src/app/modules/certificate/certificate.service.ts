import httpStatus from 'http-status';
import ApiError from '../../../errors/ApiErrors';
import { Enrollment, Certificate } from '../../../models';
import Course from '../../modules/course/course.model';
import User from '../../modules/auth/auth.model';
import { Types } from 'mongoose';

// Get user's certificates
const getUserCertificates = async (userId: string) => {
    const certificates = await Certificate.find({ user: userId })
        .populate('course', 'title thumbnail category')
        .sort('-issuedAt')
        .lean();

    return certificates;
};

// Get certificate by ID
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

    // Only allow owner to view their certificate
    if (certificate.user._id.toString() !== userId) {
        throw new ApiError(httpStatus.FORBIDDEN, 'You can only view your own certificates');
    }

    return certificate;
};

// Get certificate by certificate number (public verification)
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

// Generate certificate for completed course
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

    // Check if certificate already exists
    const existingCertificate = await Certificate.findOne({
        user: userId,
        course: enrollment.course._id,
    });

    if (existingCertificate) {
        return existingCertificate;
    }

    // Get course and user details
    const course = await Course.findById(enrollment.course._id);
    const user = await User.findById(userId);

    if (!course || !user) {
        throw new ApiError(httpStatus.NOT_FOUND, 'Course or user not found');
    }

    // Create certificate
    const certificate = await Certificate.create({
        user: new Types.ObjectId(userId),
        course: enrollment.course._id,
        enrollment: enrollment._id,
        courseTitleAtIssue: course.title,
        studentNameAtIssue: user.name,
    });

    return certificate;
};

// Auto-generate certificate when course is completed
const autoGenerateCertificate = async (enrollmentId: string) => {
    const enrollment = await Enrollment.findById(enrollmentId);

    if (!enrollment || enrollment.progress < 100) {
        return null;
    }

    // Check if certificate already exists
    const existingCertificate = await Certificate.findOne({
        user: enrollment.user,
        course: enrollment.course,
    });

    if (existingCertificate) {
        return existingCertificate;
    }

    // Get course and user details
    const course = await Course.findById(enrollment.course);
    const user = await User.findById(enrollment.user);

    if (!course || !user) {
        return null;
    }

    // Create certificate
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
