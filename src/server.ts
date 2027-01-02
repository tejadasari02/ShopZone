
import "dotenv/config";

import express from "express";
import connectDB from "./config/database";

import adminAuthRoutes from "./routes/adminAuthRoutes";
import userAuthRoutes from "./routes/userAuthRoutes";
import categoryRoutes from "./routes/categoryRoutes";
import productRoutes from "./routes/productRoutes";
import cartRoutes from "./routes/cartRoutes";

const app = express();

app.use(express.json());

// API Routes

app.use("/api/admin", adminAuthRoutes);
app.use("/api/user", userAuthRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/products", productRoutes);
app.use("/api/cart", cartRoutes);

const PORT = Number(process.env.PORT) || 5000;

const startServer = async (): Promise<void> => {
    try {
        await connectDB();

        app.listen(PORT, () => {
            console.log(`ShopZone server running on port ${PORT}`);
            console.log("EMAIL_USER loaded:", Boolean(process.env.EMAIL_USER));
            console.log("EMAIL_PASS loaded:", Boolean(process.env.EMAIL_PASS));
        });
    } catch (error) {
        console.error("Server startup failed:", error);
        process.exit(1);
    }
};

startServer();
