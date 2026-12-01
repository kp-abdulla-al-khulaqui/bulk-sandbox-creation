/**
 * One-time login helper.
 *
 * App Store Connect requires an Apple ID login + 2FA, which can't be automated
 * reliably. Run this once: a browser opens, you log in manually, then press
 * Enter in the terminal. Your authenticated session is saved to `auth.json`
 * so the bulk-creation script can reuse it without logging in again.
 *
 *   npm run login
 */
import { chromium } from "playwright";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import config from "../config.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const AUTH_PATH = resolve(__dirname, "..", "auth.json");

async function main() {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  await page.goto(config.baseUrl, { waitUntil: "domcontentloaded" });

  console.log("\n  A browser window is open.");
  console.log("  1. Sign in to App Store Connect (handle any 2FA).");
  console.log("  2. Make sure you land on the Sandbox > Testers page.");
  console.log("  3. Then come back here and press Enter.\n");

  const rl = createInterface({ input: process.stdin, output: process.stdout });
  await rl.question("  Press Enter once you are logged in... ");
  rl.close();

  await context.storageState({ path: AUTH_PATH });
  console.log(`\n  ✓ Session saved to ${AUTH_PATH}`);

  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
