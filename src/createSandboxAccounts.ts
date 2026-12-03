/**
 * Bulk-create App Store Connect sandbox tester accounts.
 *
 * Reuses the session saved by `npm run login` (auth.json). For each account it:
 *   - opens the "New Tester" modal
 *   - fills First/Last name, Email, Password, Confirm Password, Country
 *   - submits and waits for the modal to close
 *
 * Edit config.ts, then:
 *   npm run login      # once, to authenticate
 *   npm run create     # bulk create
 */
import { chromium, type Page, type BrowserContext } from "playwright";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import config from "../config.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const AUTH_PATH = resolve(__dirname, "..", "auth.json");

interface Account {
  index: number;
  email: string;
  firstName: string;
  lastName: string;
  password: string;
  country: string;
}

function buildAccounts(): Account[] {
  const accounts: Account[] = [];
  for (let i = 0; i < config.count; i++) {
    const index = config.startIndex + i;
    accounts.push({
      index,
      email: `${config.emailPrefix}${index}${config.emailPostfix}`,
      firstName: config.firstName,
      lastName: config.lastName,
      password: config.password,
      country: config.country,
    });
  }
  return accounts;
}

/** The common ways App Store Connect exposes the "add tester" action. */
function addTesterButtonCandidates(page: Page) {
  return [
    page.getByRole("button", { name: /new tester/i }),
    page.getByRole("button", { name: /add tester/i }),
    page.getByRole("button", { name: /^add$/i }),
    page.getByRole("button", { name: /create/i }),
    page.locator('button[aria-label*="add" i]'),
  ];
}

/** Wait until the SPA has hydrated enough that the "add tester" button is live. */
async function waitForAppReady(page: Page, timeoutMs = 30_000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    for (const candidate of addTesterButtonCandidates(page)) {
      if (await candidate.first().isVisible().catch(() => false)) return;
    }
    await page.waitForTimeout(500);
  }
  throw new Error(
    'App Store Connect did not become ready (no "add tester" button appeared). ' +
      "Check that auth.json is still valid (re-run `npm run login`) and that baseUrl is correct."
  );
}

/** Open the "New Tester" modal by clicking the add/create button on the page. */
async function openNewTesterModal(page: Page): Promise<void> {
  const modal = page.getByTestId("sandbox-tester-new-modal");
  if (await modal.isVisible().catch(() => false)) return;

  for (const candidate of addTesterButtonCandidates(page)) {
    const btn = candidate.first();
    if (await btn.isVisible().catch(() => false)) {
      await btn.click();
      await modal.waitFor({ state: "visible", timeout: 10_000 });
      return;
    }
  }

  throw new Error(
    'Could not find the "New Tester" button. Open the modal manually and re-run, ' +
      "or update the selectors in addTesterButtonCandidates()."
  );
}

/** Fill and submit the "New Tester" form for a single account. */
async function createAccount(page: Page, account: Account): Promise<void> {
  const form = page.getByTestId("sandbox-tester-new-modal");

  await form.locator('input[name="firstName"]').fill(account.firstName);
  await form.locator('input[name="lastName"]').fill(account.lastName);
  await form.locator('input[name="acAccountName"]').fill(account.email);
  await form.locator('input[name="acAccountPassword"]').fill(account.password);
  await form.locator('input[name="confirmPassword"]').fill(account.password);
  await form.locator('select[name="storeFront"]').selectOption(account.country);

  // Submit — the create/invite button lives in the modal footer.
  const submit = page
    .getByRole("button", { name: /^(create|invite|save|add)$/i })
    .last();
  await submit.click();

  // Wait for the modal to close, which signals success.
  await form.waitFor({ state: "hidden", timeout: 20_000 });
}

async function main() {
  if (!existsSync(AUTH_PATH)) {
    console.error(
      `\n  No saved session found at ${AUTH_PATH}.\n  Run "npm run login" first.\n`
    );
    process.exit(1);
  }

  const accounts = buildAccounts();
  console.log(`\n  Creating ${accounts.length} sandbox tester account(s):`);
  for (const a of accounts) console.log(`    - ${a.email}`);
  console.log("");

  const browser = await chromium.launch({ headless: config.headless });
  const context: BrowserContext = await browser.newContext({
    storageState: AUTH_PATH,
  });
  const page = await context.newPage();
  await page.goto(config.baseUrl, { waitUntil: "domcontentloaded" });

  // App Store Connect is a React SPA. `domcontentloaded` fires before the app
  // finishes hydrating; interacting with the form during that window silently
  // fails (DOM values set, but React state never registers them) — which is why
  // the very first account always failed. Wait until the app is settled and the
  // "add tester" control is actually on the page before creating anything.
  await page.waitForLoadState("networkidle").catch(() => {});
  await waitForAppReady(page);

  const results: { email: string; ok: boolean; error?: string }[] = [];

  for (const account of accounts) {
    try {
      await openNewTesterModal(page);
      await createAccount(page, account);
      results.push({ email: account.email, ok: true });
      console.log(`  ✓ ${account.email}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      results.push({ email: account.email, ok: false, error: message });
      console.error(`  ✗ ${account.email} — ${message}`);

      // Try to dismiss a stuck modal before continuing.
      await page.keyboard.press("Escape").catch(() => {});
    }

    if (config.delayMs > 0) await page.waitForTimeout(config.delayMs);
  }

  const ok = results.filter((r) => r.ok).length;
  const failed = results.length - ok;
  console.log(`\n  Done. ${ok} created, ${failed} failed.`);
  if (failed > 0) {
    console.log("  Failures:");
    for (const r of results.filter((r) => !r.ok)) {
      console.log(`    - ${r.email}: ${r.error}`);
    }
  }

  await browser.close();
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
