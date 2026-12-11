import { createNeonAuth } from "@neon/neon-js/auth/next/server";

// Sign-in goes through the app's own address (/api/auth/…), which passes it on to Neon Auth. That keeps the sign-in
// cookie first-party, so it works in Safari and on an iPhone home-screen app (docs/NEON_SETUP.md).
// Needs NEON_AUTH_BASE_URL (Neon Console → Auth) and NEON_AUTH_COOKIE_SECRET (any 32+ random characters).
const baseUrl = process.env.NEON_AUTH_BASE_URL;
const secret = process.env.NEON_AUTH_COOKIE_SECRET;

const off = () => Response.json({ error: "Accounts aren't switched on yet." }, { status: 503 });
const handler = baseUrl && secret ? createNeonAuth({ baseUrl, cookies: { secret } }).handler() : null;

export const GET = handler?.GET ?? off;
export const POST = handler?.POST ?? off;
export const PUT = handler?.PUT ?? off;
export const PATCH = handler?.PATCH ?? off;
export const DELETE = handler?.DELETE ?? off;
