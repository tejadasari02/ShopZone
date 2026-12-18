
import { Router } from "express";

import {
    createCategory,
    getAllCategories,
    getCategoryById,
    updateCategory,
    deleteCategory,
} from "../controllers/categoryController";

import { verifyToken } from "../middleware/authMiddleware";
import { adminOnly } from "../middleware/adminOnly";

const router = Router();


router.get("/", getAllCategories);
router.get("/:id", getCategoryById);


router.post("/create", verifyToken, adminOnly, createCategory);
router.put("/:id", verifyToken, adminOnly, updateCategory);
router.delete("/:id", verifyToken, adminOnly, deleteCategory);

export default router;
