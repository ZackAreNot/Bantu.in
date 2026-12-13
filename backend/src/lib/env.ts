import "dotenv/config";

const production = process.env.VERCEL_ENV
  ? process.env.VERCEL_ENV === "production"
  : process.env.NODE_ENV === "production";
const authSecret = process.env.AUTH_SECRET?.trim();

if (production && (!authSecret || authSecret.length < 32)) {
  throw new Error("AUTH_SECRET production harus diisi minimal 32 karakter.");
}

export const env = {
  port: Number(process.env.PORT ?? 3001),
  frontendOrigin: process.env.FRONTEND_ORIGIN ?? "http://localhost:5175,http://localhost:5173",
  databaseUrl: process.env.DATABASE_URL ?? "",
  production,
  authSecret: authSecret || "bantuin-local-dev-secret-change-in-production",
};
