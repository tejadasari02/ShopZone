
import mongoose, { Schema, Document } from "mongoose";

export interface IAdmin extends Document {
    name: string;
    email: string;
    mobile: string;
    password: string;
    role: "admin" | "superadmin";
    isLoggedIn: boolean;
    isActive: boolean;
    loginHistory: Date[];
}

const adminSchema = new Schema<IAdmin>(
    {
        name: {
            type: String,
            required: true,
            trim: true,
        },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
        },
        mobile: {
            type: String,
            required: true,
            unique: true,
            trim: true,
        },
        password: {
            type: String,
            required: true,
            select: false,
        },
        role: {
            type: String,
            enum: ["admin", "superadmin"],
            default: "admin",
        },
        isLoggedIn: {
            type: Boolean,
            default: false,
        },
        isActive: {
            type: Boolean,
            default: true,
        },
        loginHistory: {
            type: [Date],
            default: [],
        },
    },
    {
        timestamps: true,
    }
);

const Admin = mongoose.model<IAdmin>("Admin", adminSchema);

export default Admin;


