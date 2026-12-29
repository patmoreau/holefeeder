# Apple Pay capture

Each Apple Pay tap becomes a pending payment in the mobile app, until the user approves it.

**Status (2026-12-28):** all steps written and committed. The capture itself was proven on
an iPhone with a throwaway app; the full path in Holefeeder still has to be tried with a
real payment.

## Context

An app cannot read Wallet in Canada. Apple's FinanceKit needs an entitlement and App Store
distribution in the US or the UK, and only covers Apple's own US products and some UK
banks.

Shortcuts can run an action on each tap, and passes it the amount, the merchant and the
card. Apps can provide that action through App Intents.

## Approach

```text
tap → Shortcuts automation → LogPaymentIntent (the app stays closed)
        ├─ queue of expo-app-intents (survives until removed, at most 100)
        └─ local notification
app opens → drain the queue → pending payments → Dashboard → purchase form → transaction
```

- **The Swift action passes text.** Reading the amount stays in tested TypeScript.
- **`AppStorage`, not a PowerSync table.** Sign-out clears PowerSync, and an expired Auth0
  session signs out about once a month.
- **An untouched form saves.** A form normally closes without saving when nothing changed,
  which would silently skip the approval.

### What the device showed (2026-12-28, iOS 27, phone in French)

Four purchases, with the app closed:

- All four were captured and none was lost before the app opened.
- The amount arrives as `48,37 $`, with a non-breaking space before the `$`.
- The notification shows right away, and iOS never asked for permission.
- iOS reported the phone as unlocked each time.

### Limits

- The user sets the automation up once on each phone; an app cannot create it.
- Users report on Apple's forums that the trigger sometimes times out and that it fires on
  declined payments. A missed tap is entered by hand, and a declined one is discarded.
- Not tested: Apple Watch, online Apple Pay, foreign currencies, a phone reported as locked.

### Rejected

- **FinanceKit** — not available in Canada.
- **Syncing pending payments** — needs backend and web work for data that only matters on
  the phone that paid.
- **Recording the transaction directly** — declined payments would count.

## Layout

In `frontend/apps/holefeeder-mobile/`:

| Thing | Location |
|---|---|
| Swift action and its translations | `app-intents/` |
| Amount reading, use cases, repository port | `src/flows/core/pending-payments/` |
| Storage | `src/flows/persistence/pending-payments-repository-in-app-storage.ts` |
| Queue consumer, notification tap, E2E link | `src/flows/events/payment-captured/` |
| Dashboard section | `src/flows/presentation/pending-payments/` |
| Setup steps and alert permission | `src/flows/presentation/apple-pay-setup/` |

The rules are in [Transaction Rules](../business-rules/transaction.md#pending-payments).
