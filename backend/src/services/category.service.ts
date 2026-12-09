
import mongoose from "mongoose";
import Category from "../models/Category";
import Product from "../models/Product";

// Generate Category Slug
const generateCategorySlug = (name: string): string => {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
};

// Create Category
export const createCategory = async (data: {
  name: string;
  description?: string;
  image?: string;
  parentCategory?: string | null;
}) => {
  const slug = generateCategorySlug(data.name);

  const existingCategory = await Category.findOne({
    slug,
  });

  if (existingCategory) {
    throw new Error("Category already exists");
  }

  let parentCategoryId: mongoose.Types.ObjectId | null = null;

  if (data.parentCategory) {
    if (!mongoose.Types.ObjectId.isValid(data.parentCategory)) {
      throw new Error("Invalid parent category ID");
    }

    const parent = await Category.findById(data.parentCategory);
    if (!parent) {
      throw new Error("Parent category not found");
    }

    parentCategoryId = parent._id;
  }

  const category = await Category.create({
    name: data.name,
    slug,
    description: data.description,
    image: data.image,
    parentCategory: parentCategoryId,
  });

  return category;
};

// Get All Categories for Admin
export const getAllCategories = async (
  isActive?: boolean,
  page: number = 1,
  limit: number = 10
) => {
  const filter: {
    isActive?: boolean;
  } = {};

  if (isActive !== undefined) {
    filter.isActive = isActive;
  }

  const skip = (page - 1) * limit;

  const [categories, total] = await Promise.all([
    Category.find(filter)
      .populate("parentCategory", "name slug")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    Category.countDocuments(filter),
  ]);

  return {
    categories,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// Get Active Categories for Public
export const getActiveCategories = async () => {
  return Category.find({
    isActive: true,
  })
    .populate("parentCategory", "name slug")
    .sort({ name: 1 })
    .lean();
};

// Update Category
export const updateCategory = async (
  categoryId: string,
  data: {
    name?: string;
    description?: string;
    image?: string;
    parentCategory?: string | null;
    isActive?: boolean;
  }
) => {
  if (!mongoose.Types.ObjectId.isValid(categoryId)) {
    throw new Error("Invalid category ID");
  }

  const category = await Category.findById(categoryId);

  if (!category) {
    throw new Error("Category not found");
  }

  if (data.name !== undefined) {
    const newSlug = generateCategorySlug(data.name);

    const existingCategory = await Category.findOne({
      slug: newSlug,
      _id: { $ne: categoryId },
    });

    if (existingCategory) {
      throw new Error("Category already exists");
    }

    category.name = data.name;
    category.slug = newSlug;
  }

  if (data.description !== undefined) {
    category.description = data.description;
  }

  if (data.image !== undefined) {
    category.image = data.image;
  }

  if (data.parentCategory !== undefined) {
    if (data.parentCategory === null || data.parentCategory === "") {
      category.parentCategory = null;
    } else {
      if (!mongoose.Types.ObjectId.isValid(data.parentCategory)) {
        throw new Error("Invalid parent category ID");
      }

      if (data.parentCategory === categoryId) {
        throw new Error("Category cannot be its own parent");
      }

      const parent = await Category.findById(data.parentCategory);
      if (!parent) {
        throw new Error("Parent category not found");
      }

      category.parentCategory = parent._id;
    }
  }

  if (data.isActive !== undefined) {
    category.isActive = data.isActive;
  }

  await category.save();

  return category;
};

// Delete Category
export const deleteCategory = async (categoryId: string) => {
  if (!mongoose.Types.ObjectId.isValid(categoryId)) {
    throw new Error("Invalid category ID");
  }

  const category = await Category.findById(categoryId);

  if (!category) {
    throw new Error("Category not found");
  }

  // Prevent deletion if products are using this category
  const productExists = await Product.exists({
    category: category._id,
  });

  if (productExists) {
    throw new Error("Category is being used by products");
  }

  const childExists = await Category.exists({
    parentCategory: category._id,
  });

  if (childExists) {
    throw new Error("Category has subcategories");
  }

  await Category.deleteOne({
    _id: categoryId,
  });

  return {
    id: category._id,
    name: category.name,
    deleted: true,
  };
};
