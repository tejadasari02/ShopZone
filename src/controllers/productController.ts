import { Request,Response } from "express";
import mongoose from "mongoose";


import Product from "../models/Product";
import Category from "../models/Category";


const calculateActualPrice = (
    mrp: number,
    discount: number
): number => {
    return Number((mrp - (mrp * discount) / 100).toFixed(2));
};
export const createProduct = async (
    req: Request,
    res: Response
): Promise<Response> => {
    try {
        const {
            name,
            slug,
            brand,
            category,
            description,
            mrp,
            discount = 0,
            stock,
            images = [],
        } = req.body;

        // Required fields validation
        if (
            !name ||
            !slug ||
            !brand ||
            !category ||
            !description ||
            mrp === undefined ||
            stock === undefined
        ) {
            return res.status(400).json({
                success: false,
                message: "All required fields must be provided",
            });
        }

        // Validate category ID
        if (!mongoose.isValidObjectId(category)) {
            return res.status(400).json({
                success: false,
                message: "Invalid category ID",
            });
        }

        // Validate numeric fields
        const productMRP = Number(mrp);
        const productDiscount = Number(discount);
        const productStock = Number(stock);

        if (
            !Number.isFinite(productMRP) ||
            !Number.isFinite(productDiscount) ||
            !Number.isInteger(productStock) ||
            productMRP <= 0 ||
            productDiscount < 0 ||
            productDiscount > 100 ||
            productStock < 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid price, discount or stock value",
            });
        }

        // Validate images
        if (
            !Array.isArray(images) ||
            !images.every(
                (image) =>
                    typeof image === "string" &&
                    image.trim().length > 0
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Images must be an array of valid strings",
            });
        }

        // Check category exists and is active
        const existingCategory = await Category.findOne({
            _id: category,
            isActive: true,
        });

        if (!existingCategory) {
            return res.status(404).json({
                success: false,
                message: "Category not found or inactive",
            });
        }

        // Normalize product details
        const normalizedName = String(name).trim();
        const normalizedSlug = String(slug).trim().toLowerCase();

        if (!normalizedName || !normalizedSlug || !String(brand).trim() || !String(description).trim()) {
            return res.status(400).json({
                success: false,
                message: "Product details cannot be empty",
            });
        }

        // Check duplicate slug
        const existingProduct = await Product.findOne({
            slug: normalizedSlug,
        });

        if (existingProduct) {
            return res.status(409).json({
                success: false,
                message: "Product slug already exists",
            });
        }

        // Calculate selling price on backend
        const actualPrice = calculateActualPrice(
            productMRP,
            productDiscount
        );

        const product = await Product.create({
            name: normalizedName,
            slug: normalizedSlug,
            brand: String(brand).trim(),
            category,
            description: String(description).trim(),
            mrp: productMRP,
            discount: productDiscount,
            actualPrice,
            stock: productStock,
            images: images.map((image: string) => image.trim()),
        });

        return res.status(201).json({
            success: true,
            message: "Product created successfully",
            product,
        });

    } catch (error: unknown) {
        console.error("Create product error:", error);

        if (
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            error.code === 11000
        ) {
            return res.status(409).json({
                success: false,
                message: "Product slug already exists",
            });
        }

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};


// 2. Get All Products (Public)
export const getAllProducts = async (
    req: Request,
    res: Response
): Promise<Response> => {
    try {
        const products = await Product.find({
            isActive: true,
        })
            .populate("category", "name slug image")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: products.length,
            products,
        });

    } catch (error: unknown) {
        console.error("Get products error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};


// 3. Get Product By ID (Public)
export const getProductById = async (
    req: Request,
    res: Response
): Promise<Response> => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID",
            });
        }

        const product = await Product.findOne({
            _id: id,
            isActive: true,
        }).populate("category", "name slug image");

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found",
            });
        }

        return res.status(200).json({
            success: true,
            product,
        });

    } catch (error: unknown) {
        console.error("Get product error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};


// 4. Update Product (Admin Only)
export const updateProduct = async (
    req: Request,
    res: Response
): Promise<Response> => {
    try {
        const { id } = req.params;

        const {
            name,
            slug,
            brand,
            category,
            description,
            mrp,
            discount,
            stock,
            images,
            isActive,
        } = req.body;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID",
            });
        }

        const product = await Product.findById(id);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found",
            });
        }

        // Update text fields
        if (name !== undefined) {
            if (typeof name !== "string" || !name.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Product name cannot be empty",
                });
            }
            product.name = name.trim();
        }

        if (slug !== undefined) {
            if (typeof slug !== "string" || !slug.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Product slug cannot be empty",
                });
            }
            product.slug = slug.trim().toLowerCase();
        }

        if (brand !== undefined) {
            if (typeof brand !== "string" || !brand.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Brand cannot be empty",
                });
            }
            product.brand = brand.trim();
        }

        if (description !== undefined) {
            if (typeof description !== "string" || !description.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Description cannot be empty",
                });
            }
            product.description = description.trim();
        }

        // Update category
        if (category !== undefined) {
            if (!mongoose.isValidObjectId(category)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid category ID",
                });
            }

            const existingCategory = await Category.findOne({
                _id: category,
                isActive: true,
            });

            if (!existingCategory) {
                return res.status(404).json({
                    success: false,
                    message: "Category not found or inactive",
                });
            }

            product.category = new mongoose.Types.ObjectId(category);
        }

        // Update price and discount
        const newMRP =
            mrp !== undefined ? Number(mrp) : product.mrp;

        const newDiscount =
            discount !== undefined
                ? Number(discount)
                : product.discount;

        if (
            !Number.isFinite(newMRP) ||
            !Number.isFinite(newDiscount) ||
            newMRP <= 0 ||
            newDiscount < 0 ||
            newDiscount > 100
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid price or discount",
            });
        }

        if (mrp !== undefined || discount !== undefined) {
            product.mrp = newMRP;
            product.discount = newDiscount;

            product.actualPrice = calculateActualPrice(
                newMRP,
                newDiscount
            );
        }

        // Update stock
        if (stock !== undefined) {
            const newStock = Number(stock);

            if (!Number.isInteger(newStock) || newStock < 0) {
                return res.status(400).json({
                    success: false,
                    message: "Stock must be a non-negative integer",
                });
            }

            product.stock = newStock;
        }

        // Update images
        if (images !== undefined) {
            if (
                !Array.isArray(images) ||
                !images.every(
                    (image) =>
                        typeof image === "string" &&
                        image.trim().length > 0
                )
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Images must be an array of valid strings",
                });
            }

            product.images = images.map(
                (image: string) => image.trim()
            );
        }

        // Update active status
        if (isActive !== undefined) {
            if (typeof isActive !== "boolean") {
                return res.status(400).json({
                    success: false,
                    message: "isActive must be true or false",
                });
            }

            product.isActive = isActive;
        }

        await product.save();

        return res.status(200).json({
            success: true,
            message: "Product updated successfully",
            product,
        });

    } catch (error: unknown) {
        console.error("Update product error:", error);

        if (
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            error.code === 11000
        ) {
            return res.status(409).json({
                success: false,
                message: "Product slug already exists",
            });
        }

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};


// 5. Delete Product (Admin Only)
export const deleteProduct = async (
    req: Request,
    res: Response
): Promise<Response> => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID",
            });
        }

        const product = await Product.findById(id);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found",
            });
        }

        // Soft delete
        product.isActive = false;
        await product.save();

        return res.status(200).json({
            success: true,
            message: "Product deactivated successfully",
        });

    } catch (error: unknown) {
        console.error("Delete product error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};