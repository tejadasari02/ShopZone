
import { Router } from "express";

import {
    registerUser,
    verifyUserOTP,
    loginUser,
    forgotPassword,
    resetPassword,
    
} from "../controllers/userAuthController";

import { verifyToken } from "../middleware/authMiddleware";
import { userOnly } from "../middleware/userOnly";

const router = Router();


router.post("/register", registerUser);
router.post("/verify-otp", verifyUserOTP);
router.post("/login", loginUser);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password/:token", resetPassword);

export default router;
