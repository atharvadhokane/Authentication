import bcrypt from "bcrypt";
import User from "../models/user.model.js";
import { generateAccessToken, generateRefreshToken } from "../utils/jwt.js";
import { generateOTP, storeOTP, verifyOTP } from "../utils/otp.js";
import { sendOTP } from "../utils/email.js";
import jwt from "jsonwebtoken";

// REGISTER
export const register = async (req, res) => {
    const { name, email, password } = req.body;

    const hashedPassword = await bcrypt.hash(password, 10);

    await User.create({ name, email, password: hashedPassword });

    const otp = generateOTP();
    await storeOTP(email, otp);
    await sendOTP(email, otp);

    res.json({ message: "OTP sent to email" });
};

// VERIFY EMAIL
export const verifyEmail = async (req, res) => {
    const { email, otp } = req.body;

    const valid = await verifyOTP(email, otp);

    if (!valid) {
        return res.status(400).json({ message: "Invalid OTP" });
    }

    await User.updateOne({ email }, { isVerified: true });

    res.json({ message: "Email verified" });
};

// LOGIN
export const login = async (req, res) => {
    const { email, password } = req.body;

    const user = await User.findOne({ email });

    if (!user || !(await bcrypt.compare(password, user.password))) {
        return res.status(400).json({ message: "Invalid credentials" });
    }

    if (!user.isVerified) {
        return res.status(403).json({ message: "Verify email first" });
    }

    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    user.refreshTokens.push({ token: refreshToken });
    await user.save();

    res.cookie("refreshToken", refreshToken, {
        httpOnly: true,
        secure: true,
        sameSite: "strict"
    });

    res.json({ accessToken });
};

// REFRESH TOKEN
export const refreshToken = async (req, res) => {
    const token = req.cookies.refreshToken;

    if (!token) return res.sendStatus(401);

    try {
        const decoded = jwt.verify(token, process.env.REFRESH_TOKEN_SECRET);

        const user = await User.findById(decoded.id);

        const exists = user.refreshTokens.find(t => t.token === token);
        if (!exists) return res.sendStatus(403);

        const newAccessToken = generateAccessToken(user);

        res.json({ accessToken: newAccessToken });
    } catch {
        res.sendStatus(403);
    }
};

// LOGOUT
export const logout = async (req, res) => {
    const token = req.cookies.refreshToken;

    const user = await User.findOne({
        "refreshTokens.token": token
    });

    if (user) {
        user.refreshTokens = user.refreshTokens.filter(
            t => t.token !== token
        );
        await user.save();
    }

    res.clearCookie("refreshToken");
    res.json({ message: "Logged out" });
};