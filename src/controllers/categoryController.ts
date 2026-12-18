import { Request,Response } from "express";
import  Jwt from "jsonwebtoken";

import Admin from "../models/Admin";
import Category from "../models/Category";
import { success, treeifyError } from "zod";


export const createCategory=async(req:Request,res:Response):Promise<Response> =>{
   try {

     const {name,slug,description,image}=req.body;

     if(!name||!slug){
        return res.status(400).json({
            success:false,
            message:"Category name and slug are required"
        })
     }
     const normalizedName=String(name).trim().toLowerCase()
     const normalizedSlug=String(slug).trim().toLowerCase()

     const existingCategory=await Category.findOne({
         $or: [
                { name: normalizedName },
                { slug: normalizedSlug },
            ],
     })

       if (existingCategory) {
            return res.status(409).json({
                success: false,
                message: "Category name or slug already exists",
            });
        }
 const category = await Category.create({
            name: normalizedName,
            slug: normalizedSlug,
            description: description
                ? String(description).trim()
                : "",
            image: image ? String(image).trim() : "",
        });
   return res.status(201).json({
            success: true,
            message: "Category created successfully",
            category,
        });
   } catch (error: unknown) {
        console.error("Create category error:", error);

        if (
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            error.code === 11000
        ) {
            return res.status(409).json({
                success: false,
                message: "Category name or slug already exists",
            });
        }

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};


export const getAllCategories=async (req:Request,res:Response):Promise<Response> =>{
    try {
        const categories=await Category.find({
             isActive: true,
        }).sort({ createdAt: -1 });

          return res.status(200).json({
            success: true,
            count: categories.length,
            categories,
        });
        
    } catch (error: unknown) {
        console.error("Get categories error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

    

export const getCategoryById=async(req:Request,res:Response):Promise<Response>=>{
    try {

        const {id}=req.params;
        const category=await Category.findOne({
             _id: id,
            isActive: true,
        })
        if (!category) {
            return res.status(404).json({
                success: false,
                message: "Category not found",
            });
        }

        return res.status(200).json({
            success: true,
            category,
        });
        
    } catch (error: unknown) {
        console.error("Get category error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

export const  updateCategory=async(req:Request,res:Response):Promise<Response>=>{
    try {
        const {id}=req.params;
        const { name, slug, description, image, isActive } = req.body;
        const category = await Category.findById(id);
         if (!category) {
            return res.status(404).json({
                success: false,
                message: "Category not found",
            });
        }

     if (name !== undefined) {
            category.name = String(name).trim();
        }

        if (slug !== undefined) {
            category.slug = String(slug).trim().toLowerCase();
        }

        if (description !== undefined) {
            category.description = String(description).trim();
        }

        if (image !== undefined) {
            category.image = String(image).trim();
        }

        if (isActive !== undefined) {
            category.isActive = isActive;
        }

        await category.save();

        return res.status(200).json({
            success: true,
            message: "Category updated successfully",
            category,
        });

    } catch (error: unknown) {
        console.error("Update category error:", error);

        if (
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            error.code === 11000
        ) {
            return res.status(409).json({
                success: false,
                message: "Category name or slug already exists",
            });
        }

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

export const deleteCategory = async (
    req: Request,
    res: Response
): Promise<Response> => {
    try {
        const { id } = req.params;

        const category = await Category.findById(id);

        if (!category) {
            return res.status(404).json({
                success: false,
                message: "Category not found",
            });
        }

        category.isActive = false;
        await category.save();

        return res.status(200).json({
            success: true,
            message: "Category deactivated successfully",
        });

    } catch (error: unknown) {
        console.error("Delete category error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};