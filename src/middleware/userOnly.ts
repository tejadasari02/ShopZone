
import { Request, Response, NextFunction } from "express";
import User from "../models/User";

export const userOnly = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user || req.user.role !== "user") {
            res.status(403).json({
                success: false,
                message: "Access denied. User only",
            });
            return;
        }

        const user = await User.findById(req.user.id).select(
            "_id isActive isEmailVerified"
        );

        if (!user || !user.isActive || !user.isEmailVerified) {
            res.status(403).json({
                success: false,
                message: "User account is inactive or not verified",
            });
            return;
        }

        next();

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "User authorization failed",
        });
    }
};
