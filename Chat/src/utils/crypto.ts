import crypto from "crypto";
import { CHAT_SECRET_KEY } from "../config/index.js";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 16;

// must be 32 bytes → store this securely in .env
const SECRET_KEY = Buffer.from(CHAT_SECRET_KEY!, "base64");

export function encryptMessage(plainText: string) {
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv(ALGORITHM, SECRET_KEY, iv);

    let encrypted = cipher.update(plainText, "utf8", "base64");
    encrypted += cipher.final("base64");

    const authTag = cipher.getAuthTag().toString("base64");

    return {
        iv: iv.toString("base64"),
        content: encrypted,
        tag: authTag,
    };
}

export function decryptMessage(encrypted: { iv: string; content: string; tag: string }) {
    const decipher = crypto.createDecipheriv(ALGORITHM, SECRET_KEY, Buffer.from(encrypted.iv, "base64"));
    decipher.setAuthTag(Buffer.from(encrypted.tag, "base64"));

    let decrypted = decipher.update(encrypted.content, "base64", "utf8");
    decrypted += decipher.final("utf8");

    return {
        iv: encrypted.iv,
        content: decrypted,
        tag: encrypted.tag,
    };;
}
