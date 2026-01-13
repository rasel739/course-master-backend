import { Document, Types } from 'mongoose';

export interface ICategory extends Document {
    _id: Types.ObjectId;
    name: string;
    slug: string;
    description?: string;
    isActive: boolean;
    order: number;
    createdAt: Date;
    updatedAt: Date;
}

export interface ICreateCategoryInput {
    name: string;
    description?: string;
    isActive?: boolean;
    order?: number;
}

export interface IUpdateCategoryInput {
    name?: string;
    description?: string;
    isActive?: boolean;
    order?: number;
}

export interface ICategoryResponse {
    categories: ICategory[];
    total: number;
}
