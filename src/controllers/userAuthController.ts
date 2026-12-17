
import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";

import User from "../models/User";
import { sendOTPEmail, sendPasswordResetEmail } from "../services/emailService";
import { generateOTP, generateOTPExpiry } from "../utils/otpGenerator";

// Generate user JWT
const generateUserToken = (userId: string): string => {
    const secret = process.env.JWT_SECRET;

    if (!secret) {
        throw new Error("JWT_SECRET is not configured");
    }

    return jwt.sign(
        {
            id: userId,
            role: "user",
        },
        secret,
        {
            expiresIn: "7d",
        }
    );
};


// REGISTER USER
export const registerUser = async (
    req: Request,
    res: Response
): Promise<Response> => {
    try {
        const { name, email, mobile, password } = req.body;

        if (!name || !email || !mobile || !password) {
            return res.status(400).json({
                success: false,
                message: "All fields are required",
            });
        }

        if (
            typeof password !== "string" ||
            password.length < 8
        ) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 8 characters",
            });
        }

        const normalizedEmail = String(email).trim().toLowerCase();
        const normalizedMobile = String(mobile).trim();

        const existingUser = await User.findOne({
            $or: [
                { email: normalizedEmail },
                { mobile: normalizedMobile },
            ],
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email or mobile number already registered",
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const otp = generateOTP();
        const hashedOTP = await bcrypt.hash(otp, 10);

        const user = await User.create({
            name: String(name).trim(),
            email: normalizedEmail,
            mobile: normalizedMobile,
            password: hashedPassword,
            otp: hashedOTP,
            otpExpiry: generateOTPExpiry(),
            isEmailVerified: false,
        });

        try {
            await sendOTPEmail(
                user.email,
                otp,
                user.name
            );
        } catch (emailError) {
            await User.findByIdAndDelete(user._id);
            throw emailError;
        }

        return res.status(201).json({
            success: true,
            message: "Registration successful. Please verify your email using the OTP.",
        });

    }  catch (error: unknown) {
    console.error("User registration error:", error);

    if (error instanceof Error) {
        console.error("Error message:", error.message);
        console.error("Error stack:", error.stack);
    }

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
       error: error instanceof Error ? error.message : "Internal server error"
    });
}
};



// VERIFY USER OTP
export const verifyUserOTP = async (
    req: Request,
    res: Response
): Promise<Response> => {
    try {
        const { email, otp } = req.body;

        if (!email || !otp) {
            return res.status(400).json({
                success: false,
                message: "Email and OTP are required",
            });
        }

        if (!/^\d{6}$/.test(String(otp))) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid 6-digit OTP",
            });
        }

        const normalizedEmail = String(email).trim().toLowerCase();

        const user = await User.findOne({
            email: normalizedEmail,
        }).select("+otp +otpExpiry");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            });
        }

        if (user.isEmailVerified) {
            return res.status(400).json({
                success: false,
                message: "Email is already verified",
            });
        }

        if (
            !user.otp ||
            !user.otpExpiry ||
            user.otpExpiry.getTime() < Date.now()
        ) {
            return res.status(400).json({
                success: false,
                message: "OTP expired. Please register again or request a new OTP.",
            });
        }

        const isOTPValid = await bcrypt.compare(
            String(otp),
            user.otp
        );

        if (!isOTPValid) {
            return res.status(400).json({
                success: false,
                message: "Invalid OTP",
            });
        }

        user.isEmailVerified = true;
        user.otp = undefined;
        user.otpExpiry = undefined;

        await user.save();

        return res.status(200).json({
            success: true,
            message: "Email verified successfully. You can now login.",
        });

    } catch (error: unknown) {
        console.error("OTP verification error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};


// USER LOGIN
export const loginUser = async (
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

        const normalizedEmail = String(email).trim().toLowerCase();

        const user = await User.findOne({
            email: normalizedEmail,
        }).select("+password");

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password",
            });
        }

        if (!user.isEmailVerified) {
            return res.status(403).json({
                success: false,
                message: "Please verify your email before login",
            });
        }

        if (!user.isActive) {
            return res.status(403).json({
                success: false,
                message: "Your account is inactive",
            });
        }

        const isPasswordValid = await bcrypt.compare(
            password,
            user.password
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password",
            });
        }

        const token = generateUserToken(user._id.toString());

        return res.status(200).json({
            success: true,
            message: "Login successful",
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                mobile: user.mobile,
                isEmailVerified: user.isEmailVerified,
            },
        });

    } catch (error: unknown) {
        console.error("User login error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};


// FORGOT PASSWORD
export const forgotPassword = async (
    req: Request,
    res: Response
): Promise<Response> => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({
                success: false,
                message: "Email is required",
            });
        }

        const normalizedEmail = String(email).trim().toLowerCase();

        const user = await User.findOne({
            email: normalizedEmail,
            isActive: true,
            isEmailVerified: true,
        });

        const genericMessage =
            "If an eligible account exists, a password reset email will be sent.";

        if (!user) {
            return res.status(200).json({
                success: true,
                message: genericMessage,
            });
        }

        const resetToken = crypto.randomBytes(32).toString("hex");

        const hashedToken = crypto
            .createHash("sha256")
            .update(resetToken)
            .digest("hex");

        user.resetPasswordToken = hashedToken;
        user.resetPasswordExpiry = new Date(
            Date.now() + 15 * 60 * 1000
        );

        await user.save();

        try {
            await sendPasswordResetEmail(
                user.email,
                resetToken,
                user.name
            );
        } catch (emailError) {
            user.resetPasswordToken = undefined;
            user.resetPasswordExpiry = undefined;
            await user.save();
            throw emailError;
        }

        return res.status(200).json({
            success: true,
            message: genericMessage,
        });

    } catch (error: unknown) {
        console.error("Forgot password error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to process password reset request",
        });
    }
};


// RESET PASSWORD
export const resetPassword = async (
    req: Request,
    res: Response
): Promise<Response> => {
    try {
        const { token } = req.params;
        const { password } = req.body;

        if (!password || typeof password !== "string") {
            return res.status(400).json({
                success: false,
                message: "New password is required",
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 8 characters",
            });
        }

        if (!token || typeof token !== "string") {
            return res.status(400).json({
                success: false,
                message: "Invalid or expired password reset link",
            });
        }

        const hashedToken = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        const user = await User.findOne({
            resetPasswordToken: hashedToken,
            resetPasswordExpiry: { $gt: new Date() },
            isActive: true,
        }).select("+resetPasswordToken +resetPasswordExpiry");

        if (!user) {
            return res.status(400).json({
                success: false,
                message: "Invalid or expired password reset link",
            });
        }

        user.password = await bcrypt.hash(password, 10);
        user.resetPasswordToken = undefined;
        user.resetPasswordExpiry = undefined;

        await user.save();

        return res.status(200).json({
            success: true,
            message: "Password reset successfully. Please login again.",
        });

    } catch (error: unknown) {
        console.error("Reset password error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};


// // GET USER PROFILE
// export const getUserProfile = async (
//     req: Request,
//     res: Response
// ): Promise<Response> => {
//     try {
//         const user = await User.findById(req.user?.id).select(
//             "-password -otp -otpExpiry -resetPasswordToken -resetPasswordExpiry"
//         );

//         if (!user) {
//             return res.status(404).json({
//                 success: false,
//                 message: "User not found",
//             });
//         }

//         return res.status(200).json({
//             success: true,
//             user,
//         });

//     } catch (error: unknown) {
//         console.error("Get user profile error:", error);

//         return res.status(500).json({
//             success: false,
//             message: "Internal server error",
//         });
//     }
// };
