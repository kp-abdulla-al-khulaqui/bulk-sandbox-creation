# Bulk Sandbox Creation

Playwright + TypeScript script to bulk-create App Store Connect **sandbox tester**
accounts from the "New Tester" modal.

## Setup

```bash
npm install
npx playwright install chromium
```

## Configure

Copy the example config, then edit your local copy (`config.ts` is git-ignored):

```bash
cp config.example.ts config.ts
```

Emails are generated as
`` `${emailPrefix}${index}${emailPostfix}` ``:

| Field          | Example          | Notes                                            |
| -------------- | ---------------- | ------------------------------------------------ |
| `emailPrefix`  | `sandboxuser`    | Text before the running index                    |
| `emailPostfix` | `@tester.com`    | Text after the index (usually the domain)        |
| `firstName`    | `Sandbox`        | Applied to every tester                          |
| `lastName`     | `Tester`         | Applied to every tester                          |
| `password`     | `Test1234!`      | Used for Password **and** Confirm Password       |
| `country`      | `USA`            | ISO-3 code matching the Country/Region dropdown  |
| `count`        | `5`              | How many accounts to create                      |
| `startIndex`   | `1`              | First index → `sandboxuser1@tester.com`          |

With the defaults above you get `sandboxuser1@tester.com` … `sandboxuser5@tester.com`.

## Run

```bash
npm run login    # once — sign in to Apple + 2FA, then press Enter (saves auth.json)
npm run create   # bulk-create the accounts
```

`npm run login` opens a browser so you can authenticate manually (Apple ID / 2FA
can't be scripted). The session is saved to `auth.json` and reused by
`npm run create`.

## Notes

- `auth.json` holds your live session — it's git-ignored. Don't share it.
- If the "New Tester" button isn't found, update the selectors in
  `openNewTesterModal()` in [src/createSandboxAccounts.ts](src/createSandboxAccounts.ts).
- Form field selectors (`firstName`, `lastName`, `acAccountName`,
  `acAccountPassword`, `confirmPassword`, `storeFront`) come straight from the
  modal's HTML and are stable.
