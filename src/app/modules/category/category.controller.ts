import httpStatus from 'http-status';
import { Request, Response } from 'express';
import catchAsync from '../../../shared/catchAsync';
import sendResponse from '../../../shared/sendResponse';
import { CategoryService } from './category.service';
import { ICategory } from './category.type';

const getAllCategories = catchAsync(async (req: Request, res: Response) => {
    const includeInactive = req.query.includeInactive === 'true';
    const categories = await CategoryService.getAllCategories(includeInactive);

    sendResponse<ICategory[]>(res, {
        statusCode: httpStatus.OK,
        success: true,
        data: categories,
    });
});

const getCategoryById = catchAsync(async (req: Request, res: Response) => {
    const id = req.params.id as string;
    const category = await CategoryService.getCategoryById(id);

    sendResponse<ICategory>(res, {
        statusCode: httpStatus.OK,
        success: true,
        data: category,
    });
});

const createCategory = catchAsync(async (req: Request, res: Response) => {
    const category = await CategoryService.createCategory(req.body);

    sendResponse<ICategory>(res, {
        statusCode: httpStatus.CREATED,
        message: 'Category created successfully',
        success: true,
        data: category,
    });
});

const updateCategory = catchAsync(async (req: Request, res: Response) => {
    const id = req.params.id as string;
    const category = await CategoryService.updateCategory(id, req.body);

    sendResponse<ICategory>(res, {
        statusCode: httpStatus.OK,
        message: 'Category updated successfully',
        success: true,
        data: category,
    });
});

const deleteCategory = catchAsync(async (req: Request, res: Response) => {
    const id = req.params.id as string;
    const result = await CategoryService.deleteCategory(id);

    sendResponse<{ message: string }>(res, {
        statusCode: httpStatus.OK,
        message: 'Category deleted successfully',
        success: true,
        data: result,
    });
});

export const CategoryController = {
    getAllCategories,
    getCategoryById,
    createCategory,
    updateCategory,
    deleteCategory,
};
