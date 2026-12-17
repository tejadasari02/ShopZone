
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

interface TokenPayload {
    id: string;
    role: "admin" | "user";
}

export const verifyToken = (
    req: Request,
    res: Response,
    next: NextFunction
): void => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            res.status(401).json({
                success: false,
                message: "Access denied. Token required",
            });
            return;
        }

        const token = authHeader.split(" ")[1];

        if (!process.env.JWT_SECRET) {
            res.status(500).json({
                success: false,
                message: "JWT_SECRET is not configured",
            });
            return;
        }

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        if (
            typeof decoded === "string" ||
            typeof decoded.id !== "string" ||
            (decoded.role !== "admin" && decoded.role !== "user")
        ) {
            res.status(401).json({
                success: false,
                message: "Invalid token payload",
            });
            return;
        }

        const payload = decoded as TokenPayload;

        req.user = {
            id: payload.id,
            role: payload.role,
        };

        next();

    } catch (error) {
        res.status(401).json({
            success: false,
            message: "Invalid or expired token",
        });
    }
};
