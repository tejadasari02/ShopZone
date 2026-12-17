
import { Request, Response, NextFunction } from "express";
import Admin from "../models/Admin";

export const adminOnly = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user || req.user.role !== "admin") {
            res.status(403).json({
                success: false,
                message: "Access denied. Admin only",
            });
            return;
        }

        const admin = await Admin.findById(req.user.id).select(
            "_id isActive role"
        );

        if (!admin || !admin.isActive) {
            res.status(403).json({
                success: false,
                message: "Admin account not found or inactive",
            });
            return;
        }

        next();

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Admin authorization failed",
        });
    }
};
