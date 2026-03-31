import bcrypt from "bcrypt";
import redis from "../config/redis.js";

export const generateOTP = () => {
    return Math.floor(100000 + Math.random() * 900000).toString();
};

export const storeOTP = async (email, otp) => {
    const hashed = await bcrypt.hash(otp, 10);

    await redis.set(`otp:${email}`, hashed, "EX", 600); // 10 min
};

export const verifyOTP = async (email, otp) => {
    const stored = await redis.get(`otp:${email}`);

    if (!stored) return false;

    const valid = await bcrypt.compare(otp, stored);

    if (valid) {
        await redis.del(`otp:${email}`);
    }

    return valid;
};