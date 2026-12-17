
import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
});

// Escape HTML to prevent HTML injection
const escapeHTML = (value: string = ""): string => {
    return value.replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
    })[char] || char);
};

// Send OTP verification email
export const sendOTPEmail = async (
    email: string,
    otp: string,
    name: string
) => {
    return transporter.sendMail({
        from: `"ShopZone" <${process.env.EMAIL_USER}>`,
        to: email,
        subject: "Verify Your Email - ShopZone",
        html: `
            <!DOCTYPE html>
            <html>
                <body style="margin:0;padding:24px;background:#f4f6f8;
                             font-family:Arial,sans-serif;">
                    <div style="max-width:500px;margin:auto;background:#fff;
                                padding:30px;border-radius:12px;">

                        <h2>Verify your email address</h2>

                        <p>Hello ${escapeHTML(name)},</p>

                        <p>Thank you for registering with ShopZone.
                           Use the OTP below to verify your email.</p>

                        <div style="background:#f0f4ff;padding:18px;
                                    text-align:center;border-radius:8px;
                                    font-size:32px;font-weight:bold;
                                    letter-spacing:8px;color:#2457c5;">
                            ${escapeHTML(otp)}
                        </div>

                        <p>This OTP expires in <strong>5 minutes</strong>.</p>

                        <p>If you did not request this, ignore this email.</p>
                    </div>
                </body>
            </html>
        `,
    });
};

// Send password reset email
export const sendPasswordResetEmail = async (
    email: string,
    token: string,
    name: string
) => {
    const frontendURL = process.env.FRONTEND_URL;

    if (!frontendURL) {
        throw new Error("FRONTEND_URL is not configured");
    }

    const resetLink =
        `${frontendURL}/reset-password/${encodeURIComponent(token)}`;

    return transporter.sendMail({
        from: `"ShopZone" <${process.env.EMAIL_USER}>`,
        to: email,
        subject: "Reset Your ShopZone Password",
        html: `
            <!DOCTYPE html>
            <html>
                <body style="margin:0;padding:24px;background:#f4f6f8;
                             font-family:Arial,sans-serif;">

                    <div style="max-width:500px;margin:auto;background:#fff;
                                padding:30px;border-radius:12px;">

                        <h2>Reset Your Password</h2>

                        <p>Hello ${escapeHTML(name)},</p>

                        <p>We received a request to reset your ShopZone
                           account password.</p>

                        <div style="text-align:center;margin:30px 0;">
                            <a href="${escapeHTML(resetLink)}"
                               style="background:#183d32;color:#fff;
                                      padding:14px 28px;border-radius:25px;
                                      text-decoration:none;font-weight:bold;">
                                Reset Password
                            </a>
                        </div>

                        <p>This reset link expires in
                           <strong>15 minutes</strong>.</p>

                        <p>If you did not request this, ignore this email.</p>

                        <hr />

                        <p style="color:#777;font-size:12px;">
                            This is an automated email from ShopZone.
                        </p>
                    </div>
                </body>
            </html>
        `,
    });
};
