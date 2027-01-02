
import { Request, Response } from "express";
import mongoose from "mongoose";

import Cart from "../models/Cart";
import Product from "../models/Product";


export const addToCart = async (
    req: Request,
    res: Response
): Promise<void> => {
    try {
        const userId = req.user?.id;
        const { productId, quantity = 1 } = req.body;

        if (!userId) {
            res.status(401).json({
                success: false,
                message: "User authentication required",
            });
            return;
        }

        if (!mongoose.Types.ObjectId.isValid(productId)) {
            res.status(400).json({
                success: false,
                message: "Invalid product ID",
            });
            return;
        }

        if (!Number.isInteger(quantity) || quantity < 1) {
            res.status(400).json({
                success: false,
                message: "Quantity must be a positive integer",
            });
            return;
        }

        const product = await Product.findOne({
            _id: productId,
            isActive: true,
        });

        if (!product) {
            res.status(404).json({
                success: false,
                message: "Product not found",
            });
            return;
        }

        if (product.stock < quantity) {
            res.status(400).json({
                success: false,
                message: "Requested quantity is not available",
            });
            return;
        }

        let cart = await Cart.findOne({ user: userId });

        if (!cart) {
            cart = new Cart({
                user: userId,
                items: [],
            });
        }

        const existingItem = cart.items.find(
            (item) => item.product.toString() === productId
        );

        if (existingItem) {
            const newQuantity = existingItem.quantity + quantity;

            if (newQuantity > product.stock) {
                res.status(400).json({
                    success: false,
                    message: "Requested quantity exceeds available stock",
                });
                return;
            }

            existingItem.quantity = newQuantity;
        } else {
            cart.items.push({
                product: new mongoose.Types.ObjectId(productId),
                quantity,
            });
        }

        await cart.save();

        res.status(200).json({
            success: true,
            message: "Product added to cart successfully",
            cart,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to add product to cart",
        });
    }
};



export const getCart = async (
    req: Request,
    res: Response
): Promise<void> => {
    try {
        const userId = req.user?.id;

        if (!userId) {
            res.status(401).json({
                success: false,
                message: "User authentication required",
            });
            return;
        }

        const cart = await Cart.findOne({ user: userId }).populate({
            path: "items.product",
            select: "name brand actualPrice mrp discount images stock isActive",
        });

        if (!cart) {
            res.status(200).json({
                success: true,
                message: "Cart is empty",
                cart: null,
            });
            return;
        }

        res.status(200).json({
            success: true,
            message: "Cart fetched successfully",
            cart,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to fetch cart",
        });
    }
};


// 3. Update Cart Item Quantity
export const updateCartQuantity = async (
    req: Request,
    res: Response
): Promise<void> => {
    try {
        const userId = req.user?.id;
        const { productId } = req.params;
        const { quantity } = req.body;

        if (!userId) {
            res.status(401).json({
                success: false,
                message: "User authentication required",
            });
            return;
        }

        if (typeof productId !== "string" || !mongoose.Types.ObjectId.isValid(productId)) {
            res.status(400).json({
                success: false,
                message: "Invalid product ID",
            });
            return;
        }

        if (!Number.isInteger(quantity) || quantity < 1) {
            res.status(400).json({
                success: false,
                message: "Quantity must be a positive integer",
            });
            return;
        }

        const product = await Product.findOne({
            _id: productId,
            isActive: true,
        });

        if (!product) {
            res.status(404).json({
                success: false,
                message: "Product not found or inactive",
            });
            return;
        }

        if (quantity > product.stock) {
            res.status(400).json({
                success: false,
                message: "Requested quantity exceeds available stock",
            });
            return;
        }

        const cart = await Cart.findOne({ user: userId });

        if (!cart) {
            res.status(404).json({
                success: false,
                message: "Cart not found",
            });
            return;
        }

        const item = cart.items.find(
            (item) => item.product.toString() === productId
        );

        if (!item) {
            res.status(404).json({
                success: false,
                message: "Product not found in cart",
            });
            return;
        }

        item.quantity = quantity;

        await cart.save();

        res.status(200).json({
            success: true,
            message: "Cart quantity updated successfully",
            cart,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to update cart quantity",
        });
    }
};


// 4. Remove Product from Cart
export const removeFromCart = async (
    req: Request,
    res: Response
): Promise<void> => {
    try {
        const userId = req.user?.id;
        const { productId } = req.params;

        if (!userId) {
            res.status(401).json({
                success: false,
                message: "User authentication required",
            });
            return;
        }

        if (typeof productId !== "string" || !mongoose.Types.ObjectId.isValid(productId)) {
            res.status(400).json({
                success: false,
                message: "Invalid product ID",
            });
            return;
        }

        const cart = await Cart.findOne({ user: userId });

        if (!cart) {
            res.status(404).json({
                success: false,
                message: "Cart not found",
            });
            return;
        }

        const itemExists = cart.items.some(
            (item) => item.product.toString() === productId
        );

        if (!itemExists) {
            res.status(404).json({
                success: false,
                message: "Product not found in cart",
            });
            return;
        }

        cart.items = cart.items.filter(
            (item) => item.product.toString() !== productId
        );

        await cart.save();

        res.status(200).json({
            success: true,
            message: "Product removed from cart successfully",
            cart,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to remove product from cart",
        });
    }
};


// 5. Clear Cart
export const clearCart = async (
    req: Request,
    res: Response
): Promise<void> => {
    try {
        const userId = req.user?.id;

        if (!userId) {
            res.status(401).json({
                success: false,
                message: "User authentication required",
            });
            return;
        }

        const cart = await Cart.findOne({ user: userId });

        if (!cart) {
            res.status(404).json({
                success: false,
                message: "Cart not found",
            });
            return;
        }

        cart.items = [];

        await cart.save();

        res.status(200).json({
            success: true,
            message: "Cart cleared successfully",
            cart,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to clear cart",
        });
    }
};
