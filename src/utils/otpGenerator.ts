
import crypto from "crypto";

// Generate a 6-digit OTP
export const generateOTP = (): string => {
    return crypto.randomInt(100000, 1000000).toString();
};

// Generate OTP expiry time (5 minutes)
export const generateOTPExpiry = (): Date => {
    return new Date(Date.now() + 5 * 60 * 1000);
};
