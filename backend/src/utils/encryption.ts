
import "dotenv/config";
import {
    randomBytes,
    createCipheriv,
    createDecipheriv
} from "node:crypto";

function getKey() {
    const key = process.env.ENCRYPTION_KEY;

    if (!key || !/^[a-fA-F0-9]{64}$/.test(key)) {
        throw new Error("Invalid ENCRYPTION_KEY");
    }

    return Buffer.from(key, "hex");
}

export function encrypt(value: string): string {
    const iv = randomBytes(12);

    const cipher = createCipheriv(
        "aes-256-gcm",
        getKey(),
        iv
    );

    const encrypted = Buffer.concat([
        cipher.update(value, "utf8"),
        cipher.final()
    ]);

    const authTag = cipher.getAuthTag();

    return [
        iv.toString("hex"),
        authTag.toString("hex"),
        encrypted.toString("hex")
    ].join(":");
}

export function decrypt(value: string): string {
    const [iv, authTag, encrypted] = value.split(":");

    const decipher = createDecipheriv(
        "aes-256-gcm",
        getKey(),
        Buffer.from(iv, "hex")
    );

    decipher.setAuthTag(Buffer.from(authTag, "hex"));

    const decrypted = Buffer.concat([
        decipher.update(Buffer.from(encrypted, "hex")),
        decipher.final()
    ]);

    return decrypted.toString("utf8");
}
