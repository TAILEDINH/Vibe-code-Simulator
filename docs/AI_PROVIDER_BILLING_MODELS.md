# AI Provider Billing Models & Rate-Limit Policy Reference

- **Last Researched Date:** `2026-12-18`
- **Source of Truth in Code:** `src/core/ai/billingProfiles.ts` (`PROVIDER_BILLING_PROFILES`)
- **Branding Note:** Player-facing UI, localization dictionaries (15 locales), and dist bundles strictly use fictional in-universe provider names verified by `npm run audit:branding -- --check-dist`. Internal IDs (`openai`, `anthropic`, `google`, `openrouter`, `deepseek`, `xai`, `mistral`, `alibaba_qwen`) map each provider cleanly to its researched real-world policy archetype.

---

## 1. Core Architectural Separation

The simulation enforces a strict three-way separation across **both Demo Edition and Full Game**:

| Resource Domain | Applies To | Enforced Limits | Reset / Recovery Mechanism |
|---|---|---|---|
| **A. Financial Limits** | Usage-Based API Accounts (`prepaid_usage`, `pay_as_you_go`, `postpaid_invoice`, `aggregator_credits`) | Available credit balance (reservation-aware), user monthly spending cap, provider tier monthly spend ceiling (`min(userCap, tierCeiling)`), aggregator top-up fee | Credit top-ups, raising monthly cap, monthly billing period rollover, automatic tier upgrades |
| **B. Usage Rate Limits** | API Accounts (provider-specific strategy) & Subscription Accounts (plan RPM/TPM/concurrency) | RPM, TPM or split ITPM/OTPM, daily RPD (where applicable), max concurrency, shared-capacity overload | Strictly driven by `simEpochMs`: 60s rolling expiry, continuous token-bucket refill, fixed minute boundary, daily UTC boundary (`00:00 UTC` / `08:00 UTC`), overload cooldown expiry |
| **C. Subscription Quotas** | Fixed-Fee Subscription Accounts (`subscription_quota`) **ONLY** | 5-hour rolling compute window + weekly fair-use quota pool | 5-hour rolling window reset (started on first turn) & weekly boundary reset; **NEVER applied to usage-based API accounts** |

---

## 2. Playable Demo Edition Providers

### 2.1 AetherMind Labs (Internal ID: `openai`)
- **Official Policy References (researched `2026-12-18`):**
  - https://developers.openai.com/api/docs/guides/rate-limits
  - https://help.openai.com/en/articles/8264644-setting-up-and-managing-prepaid-api-billing
  - https://help.openai.com/en/articles/6614457-troubleshooting-api-usage-and-spend-limits
- **Configured Profile (`PROVIDER_BILLING_PROFILES.openai`):**
  - **API Billing Model:** `prepaid_usage` (0% credit top-up fee)
  - **API Rate-Limit Strategy:** `rolling_window` (60-second rolling RPM & TPM + daily RPD resetting at `00:00 UTC`)
  - **Tier Qualification Basis:** `cumulative_deposits`
  - **Usage Tiers:**
    - `tier_free` (Level 0, $0 deposit): 20 RPM / 120k TPM / 200 RPD / 2 concurrency / $100/mo ceiling
    - `tier_build` (Level 1, $5 deposit): 60 RPM / 400k TPM / 1,500 RPD / 4 concurrency / $500/mo ceiling
    - `tier_launch` (Level 2, $100 deposit): 120 RPM / 1.0M TPM / 5,000 RPD / 6 concurrency / $5,000/mo ceiling
    - `tier_grow` (Level 3, $500 deposit): 300 RPM / 2.5M TPM / 15,000 RPD / 10 concurrency / $50,000/mo ceiling
  - **Subscription Reset Model:** `five_hour_rolling` (5h session window + weekly cap, separate from API accounts)
- **What Is Modeled Accurately vs. Simplified:**
  - *Accurate:* Prepaid credit wallet deduction, deposit-qualified tier progression, rolling 60s RPM/TPM, daily RPD reset at 00:00 UTC, user monthly cap bounded by tier ceiling, strict separation from fixed-fee subscription pools.
  - *Simplified for gameplay:* Multi-day account-age waiting periods between higher tiers (e.g., 7–30 real days) are compressed to `minAccountAgeDays: 0` so a 45–75 minute Demo session experiences meaningful tier unlocks naturally.

### 2.2 Veridian Research (Internal ID: `anthropic`)
- **Official Policy References (researched `2026-12-18`):**
  - https://platform.claude.com/docs/en/api/rate-limits
- **Configured Profile (`PROVIDER_BILLING_PROFILES.anthropic`):**
  - **API Billing Model:** `postpaid_invoice` (simulated via prepaid/credit-guarded console balance + tier spend ceilings; 0% top-up fee)
  - **API Rate-Limit Strategy:** `token_bucket` (continuous partial-minute replenishment for **RPM**, **ITPM**, and **OTPM**)
  - **Cached-Input ITPM Exemption:** `cachedTokensExemptFromItpm: true` — prompt-cache read tokens do **not** consume ITPM capacity
  - **Tier Qualification Basis:** `cumulative_spend`
  - **Usage Tiers:**
    - `tier_start` (Level 1, $0 spend): 50 RPM / 260k ITPM / 60k OTPM / 4 concurrency / $500/mo ceiling
    - `tier_build` (Level 2, $40 spend): 100 RPM / 560k ITPM / 140k OTPM / 6 concurrency / $1,000/mo ceiling
    - `tier_scale` (Level 3, $200 spend): 250 RPM / 1.45M ITPM / 350k OTPM / 10 concurrency / $25,000/mo ceiling
  - **Subscription Reset Model:** `five_hour_rolling` (5h session window + weekly cap)
- **What Is Modeled Accurately vs. Simplified:**
  - *Accurate:* Continuous token-bucket refill on `simEpochMs`, independent ITPM and OTPM tracking, cached-input ITPM relief, spend-based tier upgrades, tier monthly spend ceilings, zero RPD cap.
  - *Simplified for gameplay:* Console API spend uses the player's available studio credit balance rather than net-30 enterprise invoice credit lines so players cannot accidentally go into negative cash during the Demo.

### 2.3 Solstice AI (Internal ID: `google`)
- **Official Policy References (researched `2026-12-18`):**
  - https://docs.cloud.google.com/gemini/platform/models/consumption-options/paygo/standard
- **Configured Profile (`PROVIDER_BILLING_PROFILES.google`):**
  - **API Billing Model:** `pay_as_you_go` (0% top-up fee)
  - **API Rate-Limit Strategy:** `provider_managed` (dynamic shared capacity with `supportsSharedCapacityOverload: true` and daily RPD resetting at `08:00 UTC` / `00:00 PT`)
  - **Tier Qualification Basis:** `spend_and_tenure`
  - **Usage Tiers:**
    - `paygo_tier_1` (Level 1, $0 spend): 120 RPM / 1.0M TPM / 1,500 RPD / 5 concurrency / $1,000/mo ceiling
    - `paygo_tier_2` (Level 2, $250 spend): 300 RPM / 2.5M TPM / 10,000 RPD / 8 concurrency / $10,000/mo ceiling
    - `paygo_tier_3` (Level 3, $1,000 spend): 600 RPM / 5.0M TPM / 50,000 RPD / 12 concurrency / unlimited ceiling
  - **Subscription Reset Model:** `rolling_window` (5h session window + weekly fair-use cap)
- **What Is Modeled Accurately vs. Simplified:**
  - *Accurate:* Standard Pay-As-You-Go token billing, high initial RPM/TPM, daily RPD resetting at midnight Pacific (`08:00 UTC`), explicit transient `provider_overloaded` blocker & automatic cooldown recovery on `simEpochMs`.
  - *Simplified for gameplay:* Provisioned Throughput (dedicated GSU reservations) is deferred to Full Game enterprise tiers; Demo uses Standard PayGo + prepaid studio wallet protection.

---

## 3. Full-Game & Teaser-Locked Providers (Configured, Locked in Demo)

| Fictional Brand | Internal ID | Billing Model | Rate-Limit Strategy | Notable Policy Detail | Official Reference |
|---|---|---|---|---|---|
| **Switchboard Mesh** | `openrouter` | `aggregator_credits` | `provider_managed` | Pass-through token pricing + **5.5% credit-purchase fee (min $0.80)** logged as separate `provider_fee` transaction | https://openrouter.ai/pricing, https://openrouter.ai/docs/faq |
| **Kestrel Compute** | `deepseek` | `prepaid_usage` | `concurrency` | Governed primarily by concurrent request slots (`concurrencyLimit: 6`) + cached-input ITPM relief | https://api-docs.deepseek.com/quick_start/rate_limit |
| **Valkyrie Systems** | `xai` | `prepaid_usage` | `rolling_window` | Spend-unlocked permanent rate tiers (`valkyrie_t1` -> `valkyrie_t2` at $100) | https://docs.x.ai/docs/models |
| **Boreal Labs** | `mistral` | `pay_as_you_go` | `fixed_window` | Fixed minute-boundary throughput caps (`Math.floor(nowMs / 60_000) * 60_000`) | https://docs.mistral.ai/deployment/laplateforme/tier/ |
| **Cinder Cloud** | `alibaba_qwen` | `pay_as_you_go` | `rolling_window` | Cloud pay-as-you-go token billing with rolling RPM/TPM | https://www.alibabacloud.com/help/en/model-studio/ |

---

## 4. Extensibility

Adding a new AI provider requires only appending a `ProviderBillingProfile` entry to `PROVIDER_BILLING_PROFILES` in `src/core/ai/billingProfiles.ts`. Rate-limit enforcement, token-bucket replenishment, daily RPD resets, tier progression, top-up fee computation, canonical status diagnostics, and localized UI rendering consume the registry dynamically without hardcoding provider branches.
