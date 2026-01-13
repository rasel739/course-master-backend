import httpStatus from 'http-status';
import { Category } from '../../../models';
import { ICreateCategoryInput, IUpdateCategoryInput } from './category.type';
import ApiError from '../../../errors/ApiErrors';

const getAllCategories = async (includeInactive: boolean = false) => {
    const filter = includeInactive ? {} : { isActive: true };
    const categories = await Category.find(filter).sort({ order: 1, name: 1 });
    return categories;
};

const getCategoryById = async (id: string) => {
    const category = await Category.findById(id);
    if (!category) {
        throw new ApiError(httpStatus.NOT_FOUND, 'Category not found');
    }
    return category;
};

const createCategory = async (data: ICreateCategoryInput) => {
    const existingCategory = await Category.findOne({ name: data.name });
    if (existingCategory) {
        throw new ApiError(httpStatus.BAD_REQUEST, 'Category with this name already exists');
    }

    const category = await Category.create(data);
    return category;
};

const updateCategory = async (id: string, data: IUpdateCategoryInput) => {
    const category = await Category.findById(id);
    if (!category) {
        throw new ApiError(httpStatus.NOT_FOUND, 'Category not found');
    }

    if (data.name && data.name !== category.name) {
        const existingCategory = await Category.findOne({ name: data.name });
        if (existingCategory) {
            throw new ApiError(httpStatus.BAD_REQUEST, 'Category with this name already exists');
        }
    }

    Object.assign(category, data);

    if (data.name) {
        category.slug = data.name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, '');
    }

    await category.save();
    return category;
};

const deleteCategory = async (id: string) => {
    const category = await Category.findById(id);
    if (!category) {
        throw new ApiError(httpStatus.NOT_FOUND, 'Category not found');
    }

    await Category.findByIdAndDelete(id);
    return { message: 'Category deleted successfully' };
};

const seedDefaultCategories = async () => {
    const defaultCategories = [
        { name: 'Web Development', order: 1 },
        { name: 'Mobile Development', order: 2 },
        { name: 'Data Science', order: 3 },
        { name: 'AI/ML', order: 4 },
        { name: 'DevOps', order: 5 },
        { name: 'Other', order: 6 },
    ];

    for (const cat of defaultCategories) {
        const exists = await Category.findOne({ name: cat.name });
        if (!exists) {
            await Category.create(cat);
        }
    }
};

export const CategoryService = {
    getAllCategories,
    getCategoryById,
    createCategory,
    updateCategory,
    deleteCategory,
    seedDefaultCategories,
};
