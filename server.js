require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Resend } = require('resend');

const app = express();
app.use(express.json());
app.use(cors());

// Initialize Resend with your API key
// Make sure to create a .env file and add your RESEND_API_KEY
const resend = new Resend(process.env.RESEND_API_KEY || 're_your_api_key_here');

// In-memory store for OTPs (For production, use a database like Redis or MongoDB)
const otpStore = new Map();

// Helper to generate a 6-digit OTP
function generateOTP() {
    return Math.floor(100000 + Math.random() * 900000).toString();
}

// 1. Endpoint to Send OTP
app.post('/api/auth/send-otp', async (req, res) => {
    const { email } = req.body;

    if (!email) {
        return res.status(400).json({ success: false, message: 'Email is required' });
    }

    const otp = generateOTP();

    // Store OTP with an expiration time (e.g., 5 minutes)
    const expiresAt = Date.now() + 5 * 60 * 1000;
    otpStore.set(email, { otp, expiresAt });

    try {
        // Send email using Resend
        const data = await resend.emails.send({
            from: 'AI Receptionist <pranaykahalkar.lx@gmail.com>',
            to: email,
            subject: 'Your AI Receptionist Login Code',
            html: `
                <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f8fafc; border-radius: 12px;">
                    <div style="text-align: center; margin-bottom: 30px;">
                        <h1 style="color: #0f172a; margin-bottom: 5px;">Your Secure Login Code</h1>
                        <p style="color: #64748b; font-size: 16px;">Use the OTP below to access your AI Receptionist portal.</p>
                    </div>
                    
                    <div style="background-color: #ffffff; padding: 40px; border-radius: 16px; text-align: center; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);">
                        <h2 style="letter-spacing: 5px; font-size: 36px; color: #3b82f6; margin: 0; padding: 10px; background-color: #f0f9ff; border-radius: 8px; display: inline-block;">
                            ${otp}
                        </h2>
                        <p style="color: #64748b; margin-top: 20px; font-size: 14px;">This code will expire in <b>5 minutes</b>.</p>
                    </div>
                    
                    <div style="margin-top: 30px; text-align: center; color: #94a3b8; font-size: 12px;">
                        <p>If you didn't request this code, you can safely ignore this email.</p>
                        <p>&copy; ${new Date().getFullYear()} AI Receptionist. All rights reserved.</p>
                    </div>
                </div>
            `
        });

        res.json({ success: true, message: 'OTP sent successfully', data });
    } catch (error) {
        console.error('Error sending email:', error);
        res.status(500).json({ success: false, message: 'Failed to send OTP email' });
    }
});

// 2. Endpoint to Verify OTP
app.post('/api/auth/verify-otp', (req, res) => {
    const { email, otp } = req.body;

    if (!email || !otp) {
        return res.status(400).json({ success: false, message: 'Email and OTP are required' });
    }

    const storedData = otpStore.get(email);

    if (!storedData) {
        return res.status(400).json({ success: false, message: 'No OTP requested for this email' });
    }

    if (Date.now() > storedData.expiresAt) {
        otpStore.delete(email); // Clean up expired OTP
        return res.status(400).json({ success: false, message: 'OTP has expired' });
    }

    if (storedData.otp === otp) {
        // Correct OTP! Clear it so it can't be reused
        otpStore.delete(email);
        res.json({ success: true, message: 'Authentication successful', token: 'mock_jwt_token_here' });
    } else {
        res.status(400).json({ success: false, message: 'Invalid OTP' });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log('Ensure you have set RESEND_API_KEY in your .env file!');
});
