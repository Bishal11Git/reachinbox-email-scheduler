import "dotenv/config";
import { OAuth2Client } from "google-auth-library";

const clientId = process.env.GOOGLE_CLIENT_ID;
const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
const callbackUrl = process.env.GOOGLE_CALLBACK_URL;

if (!clientId || !clientSecret || !callbackUrl) {
    throw new Error("Google OAuth configuration is missing");
}

const googleClient = new OAuth2Client(
    clientId,
    clientSecret,
    callbackUrl
);

export default googleClient;