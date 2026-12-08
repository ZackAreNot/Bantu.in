import { createApp } from "./app.js";
import { env } from "./lib/env.js";

const app = createApp();

if (!process.env.VERCEL) {
  app.listen(env.port, () => {
    console.log(`[bantu.in] Express API berjalan di http://localhost:${env.port}/api`);
  });
}

export default app;
