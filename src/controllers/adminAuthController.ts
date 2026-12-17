import { Request, Response } from "express";

import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";


import Admin from "../models/Admin";



export const registerAdmin = async (
    req: Request,
    res: Response
): Promise<Response> => {
    try {

        const{name,email,mobile,password}=req.body;
        if(!name||!mobile||!email||!password){
            return res.status(400).json({
                   success: false,
                message: "All fields are required",
            })
        }

        if(typeof password!=="string"||password.length<8){
            return res.status(400).json({
                  success: false,
                message: "Password must contain at least 8 characters",

            })
        }
         const setupKey = req.headers["x-admin-setup-key"];


        const normalizedEmail = String(email).trim().toLowerCase()
        const normalizedMobile = String(mobile).trim();

        const existingAdmin=await Admin.findOne({
           $or: [
                { email: normalizedEmail },
                { mobile: normalizedMobile },
            ],

        })
        if(existingAdmin){
            return res.status(409).json({
                 success: false,
                message: "Email or mobile number already registered",
            })
        }

        const hashedPassword = await bcrypt.hash(password, 10);


        const admin=await Admin.create({
            name: String(name).trim(),
            mobile: normalizedMobile,
            email: normalizedEmail,
            password: hashedPassword,
        })
          return res.status(201).json({
            success: true,
            message: "Admin registered successfully",
            admin: {
                id: admin._id,
                name: admin.name,
                mobile: admin.mobile,
                email: admin.email,
                role: admin.role,
            },
        });



       
    } catch (error:unknown) {
               console.error("Admin registration error:", error);
               if (
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            error.code === 11000
        ) {
            return res.status(409).json({
                success: false,
                message: "Email or mobile number already exists",
            });
        }
          return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};


export const loginAdmin = async (
    req: Request,
    res: Response
): Promise<Response> => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required",
            });
        }

        const jwtSecret = process.env.JWT_SECRET;
        if (!jwtSecret) {
            return res.status(500).json({
                success: false,
                message: "JWT_SECRET is not configured",
            });
        }

        const normalizedEmail = String(email).trim().toLowerCase();
        const admin = await Admin.findOne({ email: normalizedEmail }).select(
            "+password"
        );

        if (!admin) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password",
            });
        }

        if (!admin.isActive) {
            return res.status(403).json({
                success: false,
                message: "Your admin account is inactive",
            });
        }

        const isPasswordValid = await bcrypt.compare(password, admin.password);
        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password",
            });
        }

        const token = jwt.sign(
            {
                id: admin._id.toString(),
                role: "admin",
            },
            jwtSecret,
            { expiresIn: "1d" }
        );

        admin.loginHistory.push(new Date());
        admin.isLoggedIn = true;
        await admin.save();

        return res.status(200).json({
            success: true,
            message: "Admin login successful",
            token,
            admin: {
                id: admin._id,
                name: admin.name,
                email: admin.email,
                mobile: admin.mobile,
                role: admin.role,
                isLoggedIn: admin.isLoggedIn,
                loginHistory: admin.loginHistory,
            },
        });
    } catch (error: unknown) {
        console.error("Admin login error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};