
import { Router } from "express";

import {
    addToCart,
    getCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
} from "../controllers/cartController";

import { verifyToken } from "../middleware/authMiddleware";
import { userOnly } from "../middleware/userOnly";

const router = Router();

router.use(verifyToken, userOnly);


router.get("/", getCart);

router.post("/add", addToCart);


router.put("/update/:productId", updateCartQuantity);


router.delete("/remove/:productId", removeFromCart);


router.delete("/clear", clearCart);

export default router;
