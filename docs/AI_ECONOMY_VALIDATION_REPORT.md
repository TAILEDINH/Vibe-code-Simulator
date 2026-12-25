# AI Economy & Provider Billing Validation Report

- **Edition Validated:** Vibe Code Simulator — Demo Edition (`vibe-code-simulator-demo/`)
- **Validation Date:** `2026-12-18`
- **Scope Verified:** Provider-specific API billing profiles, rate-limit & recovery engines, universal API vs. Subscription quota separation, truthful UI & 15-locale localization, 32-item automated verification suite, and 2-product Demo balance across all playable providers.

---

## 1. Original Issues Identified in Audit

1. **False 5h/Weekly Quota Coupling on API Accounts:** Legacy Full-Game paths checked `session_quota_exhausted` / `weekly_quota_exhausted` on usage-based API accounts and included API accounts in aggregate 5-hour/weekly quota cards.
2. **Homogeneous Rate-Limit Model:** All API providers shared a single flat rolling-window check without modeling continuous token buckets (ITPM/OTPM), cached-input ITPM exemption, fixed-window resets, daily RPD UTC resets, concurrency-only pools, or transient shared-capacity overload.
3. **Missing Usage Tier Progression & Aggregator Fees:** API accounts did not automatically unlock higher RPM/TPM/concurrency tiers from qualifying deposits or cumulative spend, nor model platform credit-purchase fees (e.g., Switchboard Mesh 5.5%, min $0.80).
4. **Misleading UI Labels for API Accounts:** Top bar, compact selector, and provider cards previously displayed subscription-style `5h`/`Week` quota widgets or `0/0` counters for usage-based API accounts instead of billing model, prepaid credit balance, usage tier, and live RPM/TPM/ITPM/OTPM/RPD status.
5. **Token-Bucket Tier Upgrade Edge Case:** During validation, upgrading tiers at `elapsedMs === 0` did not immediately grant the newly unlocked capacity delta, and multi-turn project totals were checked against 1-minute TPM even on an idle bucket. Both were fixed and regression-tested.

---

## 2. Before vs. After Architecture Comparison

| Area | Before | After |
|---|---|---|
| **Billing Policy Source** | Hardcoded plan flags (`pay_as_you_go_api` vs `fixed_subscription`) | Centralized `PROVIDER_BILLING_PROFILES` (`src/core/ai/billingProfiles.ts`) with 8 distinct provider profiles |
| **API vs. Subscription Separation** | Conditional Demo-only bypass; Full Game API accounts still touched 5h/weekly pools | Universal `isUsageBasedApiAccount()` separation across **both Demo & Full Game**; `getAggregateQuotaSummary()` excludes API accounts |
| **Rate-Limit Strategies** | Single 60s rolling check | 5 strategies: `rolling_window`, `token_bucket` (RPM+ITPM+OTPM with cached-input exemption), `provider_managed` (RPD + overload), `fixed_window`, `concurrency` |
| **Usage Tiers** | Static plan RPM/TPM | Automatic tier progression (`cumulative_deposits`, `cumulative_spend`, `spend_and_tenure`) with live next-tier progress & tier monthly spend ceiling |
| **Financial Accounting** | Flat balance subtraction | Reservation-aware prepaid balance, effective monthly cap (`min(userCap, tierCeiling)`), itemized `billingTransactions`, 0% direct fee vs. 5.5% (min $0.80) aggregator fee, canonical USD internal ledger |
| **Player-Facing UI & i18n** | Subscription quota bars shown on API cards | Truthful billing model badges, credit balance, spend/cap, tier & next-tier threshold, live RPM/TPM/ITPM/OTPM/RPD, localized across all **15 locales** with 0 brand leaks |

---

## 3. Token Cost Math Verification

All per-token charges flow through `calculateRequestCost(usage, pricing)` (`src/core/ai/costCalculator.ts`):

$$\text{TotalCost}_{\text{USD}} = \frac{T_{\text{std\_in}} \cdot R_{\text{in}} + T_{\text{cached}} \cdot R_{\text{cached}} + T_{\text{cache\_write}} \cdot R_{\text{cw}} + T_{\text{out}} \cdot R_{\text{out}} + T_{\text{reason}} \cdot R_{\text{reason}}}{1{,}000{,}000} + N_{\text{tools}} \cdot R_{\text{tool}}$$

- When `cachedIsSubsetOfInput === true`, $T_{\text{std\_in}} = \max(0, T_{\text{in}} - T_{\text{cached}})$ so cached tokens are never double-billed.
- For Veridian Research (`anthropic`), `cachedTokensExemptFromItpm: true` excludes $T_{\text{cached}}$ from ITPM rate-bucket consumption while still charging the reduced cached-input dollar rate.
- Internal balances, reservations, spend caps, and ledger entries remain strictly in canonical **USD**; currency conversion (`src/i18n/currency.ts`) is presentation-only across all 15 locales.

---

## 4. Observed Automated Test & Balance Validation Results

### 4.1 Test Suite Execution Summary

| Suite | Command | Result |
|---|---|---|
| **32-Item Provider Billing & Economy Suite** | `vitest run src/core/ai/__tests__/providerBillingEconomy.test.ts` | **32 / 32 PASSED** |
| **Demo & AI Core Regression Suites (8 files)** | `vitest run demoApiClockSleep demoEdition demoBalanceSimulation quotaEngine accountAndRouter tokenAccounting costAndValidation routerAutomaticFailover` | **79 / 79 PASSED** |
| **Priority 0 API Credit & Recovery Suite** | `tsx src/core/ai/__tests__/apiCreditAndRecovery.test.ts` | **5 / 5 PASSED** |
| **TypeScript Static Check** | `tsc -p tsconfig.json --noEmit` | **0 errors** |
| **Branding & Dist Leak Audit** | `npm run audit:branding -- --check-dist` | **PASSED (13 providers checked, 0 leaks)** |

### 4.2 Two-Product Demo API Balance Metrics (Observed)

Simulated with Demo Edition ON, starting cash $245 (Demo starting $115 + ~2 early work shifts), 0% top-up fee on direct Demo providers, launching 2 complete products per run and asserting 3rd-product launch block (`DEMO_MAX_LAUNCHED_PRODUCTS = 2`):

| Scenario & Provider | Billing Model / Strategy | Ending Tier | P1 Tokens | P2 Tokens | Total Tokens | Total API Spend | Remaining Credits | Remaining Cash | Fake 5h/Wk Pauses |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|
| **Website + Website** (AetherMind / `openai`) | `prepaid_usage` / `rolling_window` | `tier_launch` | 807,756 | 807,756 | 1,615,512 | **$7.20** | $112.80 | $118.60 | **0** |
| **Website + Mobile App** (Veridian / `anthropic`) | `postpaid_invoice` / `token_bucket` | `tier_start` | 807,648 | 5,124,816 | 5,932,464 | **$5.44** | $124.56 | $108.83 | **0** |
| **Mobile App + Mobile App** (Solstice / `google`) | `pay_as_you_go` / `provider_managed` | `paygo_tier_1` | 5,127,348 | 5,127,348 | 10,254,696 | **$19.26** | $90.74 | $117.62 | **0** |

### 4.3 Two-Product Demo Subscription Balance Metrics (Observed — Unchanged & Intact)

All 5 baseline subscription scenarios (`A`–`E`) across `default_1x`, `typical_mixed`, and `aggressive_ff` remain within their target playtime bands (`45.6–67.5 min` at `1x`), with `0` weekly quota pauses, positive ending cash (`$71.35–$102.52`), and `0.00s` clock reconciliation delta. Full Game constants in `src/config/balance.ts` remain 100% untouched.

---

## 5. Known Limitations & Environment Notes

1. **Offline Deterministic Simulation Only:** All AI billing, token buckets, rate windows, and provider overload cooldowns execute offline on `simEpochMs` with zero external network calls.
2. **Windows Tauri Desktop Packaging (`.exe`):** The validation environment runs on Linux without the Windows MSVC/NSIS Tauri cross-compilation toolchain, so native `.exe` bundling was not executed here. The production web/demo bundle (`vite build` / `npm run build:demo`), TypeScript check, Vitest suites (111 tests), Priority 0 recovery suite (5 tests), and `--check-dist` branding audit all passed cleanly.
3. **Full-Game Locked Features Preserved:** Teaser providers (`deepseek`, `xai`, `mistral`, `alibaba_qwen`, `openrouter`), AI Router, and categories beyond `website` / `mobile_app` remain strictly locked in Demo Edition while fully configured for Full Game compatibility.
