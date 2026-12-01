/**
 * Example configuration for bulk sandbox account creation.
 *
 * Copy this file to `config.ts` and fill in your own values:
 *   cp config.example.ts config.ts
 *
 * `config.ts` is git-ignored so your real emails/passwords never get committed.
 *
 * Emails are generated as:  `${emailPrefix}${index}${emailPostfix}`
 * e.g. with prefix "sandboxuser", postfix "@tester.com" and index 1..N
 *      -> sandboxuser1@tester.com, sandboxuser2@tester.com, ...
 */
export interface SandboxConfig {
  /** Part of the email before the running index. e.g. "sandboxuser" */
  emailPrefix: string;
  /** Part of the email after the running index, usually the domain. e.g. "@tester.com" */
  emailPostfix: string;
  /** First name applied to every created tester. */
  firstName: string;
  /** Last name applied to every created tester. */
  lastName: string;
  /** Password applied to every created tester (also used for "Confirm Password"). */
  password: string;
  /** ISO-3 country/region code matching the <select> option value. e.g. "USA", "GBR", "DEU". */
  country: string;

  /** How many accounts to create. */
  count: number;
  /** The first index to use when generating emails (inclusive). */
  startIndex: number;

  /** App Store Connect sandbox testers page. */
  baseUrl: string;
  /** Run the browser with a visible window (recommended, needed for Apple login/2FA). */
  headless: boolean;
  /** Milliseconds to wait between account creations (be gentle on the UI). */
  delayMs: number;
}

const config: SandboxConfig = {
  emailPrefix: "sandboxuser",
  emailPostfix: "@tester.com",
  firstName: "Sandbox",
  lastName: "Tester",
  password: "Test1234!",
  country: "USA",

  count: 5,
  startIndex: 1,

  baseUrl: "https://appstoreconnect.apple.com/access/users/sandbox",
  headless: false,
  delayMs: 1500,
};

export default config;
