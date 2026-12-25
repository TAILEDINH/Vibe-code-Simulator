# Vibe Code Simulator — 15-Language Localization & Multi-Currency Guide

This document describes the centralized localization and localized display-currency architecture implemented for **Vibe Code Simulator** (Demo & Full Game shared codebase).

---

## 1. Design Principles & Invariants

1. **100% Offline, Bundled Architecture**
   - All 15 language dictionaries and all 23 currency exchange rates are bundled locally inside `src/i18n/`.
   - Zero runtime calls to external translation APIs, zero live FX API requests, zero remote web-font dependencies, and zero new npm runtime dependencies (built strictly on standard `Intl.NumberFormat`, `Intl.DateTimeFormat`, and `Intl.PluralRules`).
2. **USD-Only Internal Simulation Accounting**
   - Every internal balance, job wage, AI plan subscription cost, prepaid API balance, token cost, revenue formula, financial ledger entry, and saved game state remains strictly denominated in **USD** (`BASE_CURRENCY = 'USD'`).
   - Display currency conversion is a pure presentation-layer transform; changing language or currency never alters game balance, saves, formulas, or simulation state.
3. **Independent Language & Currency Preferences**
   - Players can pair any of the **15 languages** with any of the **23 display currencies** (for example, Japanese UI with USD, English UI with EUR, or Vietnamese UI with JPY).
   - Each language specifies a suggested default currency for first launch (and offers a dedicated one-click sync button in Settings), while switching the UI language never alters the currently selected currency, and switching currencies never alters the UI language.
4. **Reliable English Fallback & Zero Raw Keys**
   - Every locale dictionary is deep-merged at load time onto `en-US` via `deepMergeWithFallback()` (`src/i18n/deepMerge.ts`), guaranteeing that missing or blank strings fall back to English and raw translation keys never leak to players.
   - Extra locale-specific plural keys (such as Slavic `few` and `many` rules in Russian and Polish) are preserved cleanly alongside the English fallback tree.
5. **Fictional Brand Integrity**
   - All fictional AI provider, model, plan, and studio names remain untouched across all 15 locales and are checked automatically by `npm run audit:branding`.

---

## 2. Architecture Overview (`src/i18n/`)

| File / Directory | Responsibility |
|---|---|
| `src/i18n/types.ts` | Canonical `SupportedLocale` (15 BCP-47 tags), `LegacyLocale` (`'vi' \| 'en'`), `Locale`, `CurrencyCode` (23 ISO-4217 codes), `LocaleMetadata`, `CurrencyDefinition`, `PluralForms`, and dictionary types. |
| `src/i18n/locales.ts` | Authoritative 15-locale registry (`SUPPORTED_LOCALES`, `LOCALE_METADATA`), legacy `'vi'`/`'en'` & regional tag matcher (`matchSupportedLocale`, `normalizeLocale`), OS locale auto-detector (`detectSystemLocale`), and `isVietnameseLocale()` helper. |
| `src/i18n/currency.ts` | Authoritative 23-currency registry (`SUPPORTED_CURRENCIES`, `CURRENCY_DEFINITIONS`), static 17 Dec 2026 offline FX snapshot, `convertFromUsd()`, `convertToUsd()`, and reactive active display-currency store (`setActiveCurrency`, `getActiveCurrency`, `subscribeActiveCurrency`, `resolveDisplayCurrency`). |
| `src/i18n/deepMerge.ts` | `deepMergeWithFallback()`, dot-path resolver (`resolveDotPath`), `{param}` template interpolation (`interpolateTemplate`), and `Intl.PluralRules`-powered plural form selector (`selectPluralForm`). |
| `src/i18n/en.ts` | Authoritative English (`en-US`) core `Dictionary` (objectives, jobs, activities, skills, products, projects, rooms, news, events). |
| `src/i18n/vi.ts` | Authoritative Vietnamese (`vi-VN`) core `Dictionary` (preserved and normalized). |
| `src/i18n/ui.ts` | Structured `UiDictionary` (`EN_UI` & `VI_UI`) covering Main Menu, Settings (all 6 tabs + dialogs), TopBar HUD, BottomToolbar, TimeStatusHud, PauseMenu, SleepConfirm, SaveManager, DemoEnding, AppShell notices, and plural templates. |
| `src/i18n/locales/*.ts` | 13 dedicated locale bundles (`zh-CN`, `zh-TW`, `ru-RU`, `es-ES`, `es-419`, `pt-BR`, `de-DE`, `fr-FR`, `ja-JP`, `pl-PL`, `ko-KR`, `tr-TR`, `th-TH`), each exporting a `LocaleBundle` (`dict` + `ui`). |
| `src/i18n/index.ts` | Unified public API: `getDict(locale)`, `getUi(locale)`, `t(locale, key, params?)`, `tp(locale, pluralKey, count, params?)`, plus re-exports of all locale, currency, and formatting helpers. |
| `src/i18n/format.ts` | Locale- and currency-aware formatters (`formatCurrency`, `formatSignedCurrency`, `formatCompactCurrency`, `formatUsdCost`, `parseLocalizedCurrency`, `formatNumber`, `formatPercent`, `formatGameDate`, `formatDateTime`, `formatWeekday`, `formatHours`, `formatCompactNumber`). |
| `src/components/LanguageSelector.tsx` | Shared, compact, Light/Dark-themed custom dropdown rendering uniform offline `18×13px` SVG flags + native language names only (no locale codes or currency labels), portaled to `document.body` with viewport flip/clamp and keyboard navigation. |
| `src/core/guide/i18n.ts` & `src/core/guide/locales/*.ts` | Strict 15-locale Guide & Help localization system (`GUIDE_LOCALE_BUNDLES`) providing native translations for all **17 Guide topics** across **6 categories**, **5 interactive live walkthroughs** (**15 steps**), **6 contextual window onboarding hints**, **Demo objective overrides**, **6 Academy navigation labels**, and **31 Guide/Help UI chrome strings**. |
| `src/core/guide/visualTypes.ts`, `src/core/guide/visualI18n.ts` & `src/core/guide/visualLocales/*.ts` | Strict 15-locale Visual-First Guide diagram localization (`GUIDE_VISUAL_BUNDLES`) powering `src/components/guide/GuideTopicVisual.tsx` across all **17 topics** (diagram headings, node labels, captions, annotated screenshot callouts, pipeline stages, agent roles, billing labels, clock speeds, and progressive disclosure toggles). |

---

## 3. Supported Languages & Locales (15 Options)

Every language selector (Settings, Main Menu, and TopBar HUD) displays **only the country/region flag and the native language name**—never internal locale codes, currency codes, or subtitles. For Latin American Spanish (`es-419`), the Mexican flag (`🇲🇽`) is used as the regional representative icon while preserving `es-419` internally.

| Locale | Display Name | Flag | Default Currency (First Launch) | `Intl` Tag | Plural Rules Supported |
|---|---|---|---|---|---|
| `en-US` | English | 🇺🇸 | `USD` | `en-US` | `one`, `other` |
| `zh-CN` | 简体中文 | 🇨🇳 | `CNY` | `zh-CN` | `other` |
| `ru-RU` | Русский | 🇷🇺 | `RUB` | `ru-RU` | `one`, `few`, `many`, `other` |
| `es-ES` | Español | 🇪🇸 | `EUR` | `es-ES` | `one`, `other` |
| `pt-BR` | Português | 🇧🇷 | `BRL` | `pt-BR` | `one`, `other` |
| `de-DE` | Deutsch | 🇩🇪 | `EUR` | `de-DE` | `one`, `other` |
| `fr-FR` | Français | 🇫🇷 | `EUR` | `fr-FR` | `one`, `other` |
| `ja-JP` | 日本語 | 🇯🇵 | `JPY` | `ja-JP` | `other` |
| `pl-PL` | Polski | 🇵🇱 | `PLN` | `pl-PL` | `one`, `few`, `many`, `other` |
| `ko-KR` | 한국어 | 🇰🇷 | `KRW` | `ko-KR` | `other` |
| `tr-TR` | Türkçe | 🇹🇷 | `TRY` | `tr-TR` | `one`, `other` |
| `zh-TW` | 繁體中文 | 🇹🇼 | `TWD` | `zh-TW` | `other` |
| `es-419` | Español (Latinoamérica) | 🇲🇽 | `MXN` | `es-MX` | `one`, `other` |
| `th-TH` | ไทย | 🇹🇭 | `THB` | `th-TH` | `other` |
| `vi-VN` | Tiếng Việt | 🇻🇳 | `VND` | `vi-VN` | `other` |

### Legacy Compatibility & OS Locale Detection
- Legacy saves and settings storing `'vi'` or `'en'` normalize automatically to `'vi-VN'` and `'en-US'`.
- Regional OS tags map cleanly:
  - `zh-HK`, `zh-MO`, `zh-Hant`, `zh-TW` → `zh-TW`; other `zh-*` → `zh-CN`.
  - `es-MX`, `es-AR`, `es-CO`, `es-CL`, `es-PE`, `es-419`, and other LATAM subtags → `es-419`; `es-ES` / bare `es` → `es-ES`.
  - Unsupported OS locales fall back cleanly to the project default (`DEFAULT_LOCALE = 'vi-VN'`).
- Default studio names (`'Studio của bạn'`, `'Your Studio'`, and localized equivalents) are detected via `isDefaultStudioName()` so switching languages updates default names while strictly preserving custom player-entered studio names.

---

## 4. Supported Display Currencies & Static FX Snapshot (23 Currencies)

- **Snapshot Reference Date:** `2026-12-17`
- **ECB Base Anchor:** `1 EUR = 1.0711 USD` (`ratePerUsd = unitsPerEur / 1.0711` for all 20 ECB-derived currencies)
- **Direct Central Bank / Cross-Rate Overrides:** `TWD`, `RUB`, `VND`

| Code | Name | Symbol / Disambiguated | Rate (`1 USD = ...`) | Decimal Mode | Source & Reference Date |
|---|---|---|---|---|---|
| `USD` | US Dollar | `$` | `1.0000` | Standard (2 micro: 3) | Internal Base Currency (`EUR/USD = 1.0711`, 2026-12-17) |
| `EUR` | Euro | `€` | `0.933620` (`1.0 / 1.0711`) | Standard | ECB (`1.0000 / EUR`, 2026-12-17) |
| `GBP` | British Pound | `£` | `0.782821` (`0.83848 / 1.0711`) | Standard | ECB (`0.83848 / EUR`, 2026-12-17) |
| `CNY` | Chinese Yuan | `¥` / `CN¥` | `6.705070` (`7.1818 / 1.0711`) | Standard | ECB (`7.1818 / EUR`, 2026-12-17) |
| `TWD` | New Taiwan Dollar | `NT$` | `33.0992` | Standard | USD/TWD Cross-Rate Reference (2026-12-17) |
| `RUB` | Russian Ruble | `₽` | `83.2852` | Standard | Bank of Russia Official Rate (eff. 2026-12-18) |
| `JPY` | Japanese Yen | `¥` / `JP¥` | `161.1894` (`172.65 / 1.0711`) | Zero-decimal | ECB (`172.65 / EUR`, 2026-12-17) |
| `KRW` | South Korean Won | `₩` | `1344.5803` (`1440.18 / 1.0711`) | Zero-decimal | ECB (`1440.18 / EUR`, 2026-12-17) |
| `BRL` | Brazilian Real | `R$` | `5.720661` (`6.1274 / 1.0711`) | Standard | ECB (`6.1274 / EUR`, 2026-12-17) |
| `PLN` | Polish Złoty | `zł` | `4.160676` (`4.4565 / 1.0711`) | Standard | ECB (`4.4565 / EUR`, 2026-12-17) |
| `TRY` | Turkish Lira | `₺` | `51.307254` (`54.9552 / 1.0711`) | Standard | ECB (`54.9552 / EUR`, 2026-12-17) |
| `MXN` | Mexican Peso | `MX$` | `19.856596` (`21.2684 / 1.0711`) | Standard | ECB (`21.2684 / EUR`, 2026-12-17) |
| `THB` | Thai Baht | `฿` | `34.035104` (`36.455 / 1.0711`) | Standard | ECB (`36.455 / EUR`, 2026-12-17) |
| `VND` | Vietnamese Dong | `₫` | `25707` | Zero-decimal | State Bank of Vietnam Central Rate via VietinBank (2026-12-17) |
| `IDR` | Indonesian Rupiah | `Rp` | `18447.5492` (`19759.17 / 1.0711`) | Zero-decimal | ECB (`19759.17 / EUR`, 2026-12-17) |
| `INR` | Indian Rupee | `₹` | `92.301372` (`98.864 / 1.0711`) | Standard | ECB (`98.864 / EUR`, 2026-12-17) |
| `PHP` | Philippine Peso | `₱` | `64.148072` (`68.709 / 1.0711`) | Standard | ECB (`68.709 / EUR`, 2026-12-17) |
| `MYR` | Malaysian Ringgit | `RM` | `4.182523` (`4.4799 / 1.0711`) | Standard | ECB (`4.4799 / EUR`, 2026-12-17) |
| `SGD` | Singapore Dollar | `S$` | `1.301653` (`1.3942 / 1.0711`) | Standard | ECB (`1.3942 / EUR`, 2026-12-17) |
| `HKD` | Hong Kong Dollar | `HK$` | `7.833442` (`8.3904 / 1.0711`) | Standard | ECB (`8.3904 / EUR`, 2026-12-17) |
| `CAD` | Canadian Dollar | `CA$` | `1.443843` (`1.5465 / 1.0711`) | Standard | ECB (`1.5465 / EUR`, 2026-12-17) |
| `AUD` | Australian Dollar | `A$` | `1.552703` (`1.6631 / 1.0711`) | Standard | ECB (`1.6631 / EUR`, 2026-12-17) |
| `CHF` | Swiss Franc | `CHF` | `0.868453` (`0.9302 / 1.0711`) | Standard | ECB (`0.9302 / EUR`, 2026-12-17) |

### Symbol Disambiguation & Edge Cases
- Dollar-family currencies (`CAD`, `AUD`, `MXN`, `TWD`, `SGD`, `HKD`, `BRL`) enforce unambiguous prefixes (`CA$`, `A$`, `MX$`, `NT$`, `S$`, `HK$`, `R$`) so they never collide with bare `$` (`USD`).
- `CNY` and `JPY` disambiguate to `CN¥` / `JP¥` when displayed outside their native `zh-CN` / `ja-JP` locales.
- Zero-decimal currencies (`JPY`, `KRW`, `VND`, `IDR`) round cleanly to whole integers and format sub-unit API token costs cleanly (e.g., `<1 ₫`).

---

## 5. Settings Persistence & Live Reactivity

`src/core/settings/appSettings.ts` extends `AppSettings` with:
- `locale: SupportedLocale` — normalized across all 15 BCP-47 tags (legacy `'vi'`/`'en'` migrated automatically).
- `currency: CurrencyCode` — persisted independently of `locale` (defaults to the locale's suggested currency only when unset).
- `localeManuallySelected: boolean` & `currencyManuallySelected: boolean` — preserves manual player choices across restarts and language switches.
- `createFirstLaunchAppSettings()` — auto-detects the OS/browser locale on first launch (`detectSystemLocale`), sets its suggested currency, and syncs `setActiveCurrency(settings.currency)`.
- `loadAppSettings()` & `saveAppSettings()` — keep `setActiveCurrency()` synchronized with persisted settings (both browser `localStorage` and Tauri desktop settings bridge).
- `src/App.tsx` subscribes to `subscribeActiveCurrency()` so switching display currency in Settings immediately re-renders all formatted monetary values across the HUD, modals, and screens without reloading.

---

## 6. Developer API & Formatting Helpers

### Translation Helpers (`src/i18n/index.ts`)
- `getDict(locale)` — returns the merged `Dictionary` for core game entities.
- `getUi(locale)` — returns the merged `UiDictionary` for menus, HUD, settings, modals, and alerts.
- `t(locale, key, params?)` — resolves any dot-path key across `UiDictionary` or `Dictionary` with `{placeholder}` interpolation and automatic English fallback.
- `tp(locale, pluralKey, count, params?)` — selects the locale-appropriate plural form via `Intl.PluralRules` and formats `{count}` using locale number grouping.

### Formatting Helpers (`src/i18n/format.ts`)
- `formatCurrency(unitsUsd, locale, options?)` — converts internal USD to active (or explicit `options.currency`) display currency with locale-aware grouping and decimals.
- `formatSignedCurrency(unitsUsd, locale, options?)` — adds `+` for positive deltas.
- `formatCompactCurrency(unitsUsd, locale, options?)` — compact notation for HUD badges and large figures.
- `formatUsdCost(usd, locale, currency?)` — precision formatter for small API/token costs (handles `null`, `0`, sub-cent, and `<1 ₫` cases).
- `parseLocalizedCurrency(input, locale, currency?)` — parses localized user input (dot or comma decimals) back into internal USD.
- `formatNumber(value, locale, options?)`, `formatCompactNumber(value, locale)`, `formatPercent(value, locale, decimalsOrOptions?)` — locale-aware numeric/percentage formatting.
- `formatGameDate(dayIndexOrEpochMs, locale?)`, `formatDateTime(epochMs, locale)`, `formatWeekday(dayOfWeek, locale)`, `formatHours(hours, locale)` — locale-aware date/time formatting.

---

## 7. Multi-Script Offline Typography & Layout Safety

`src/index.css` defines offline OS-native font stacks scoped by `:lang(...)` so all 15 languages render crisply without external font downloads:
- **Simplified Chinese (`:lang(zh-CN)`)**: PingFang SC, Microsoft YaHei UI, Noto Sans CJK SC, Source Han Sans SC.
- **Traditional Chinese (`:lang(zh-TW)`)**: PingFang TC, Microsoft JhengHei UI, Noto Sans CJK TC.
- **Japanese (`:lang(ja)`)**: Hiragino Sans, Yu Gothic UI, Meiryo, Noto Sans CJK JP.
- **Korean (`:lang(ko)`)**: Apple SD Gothic Neo, Malgun Gothic, Noto Sans CJK KR.
- **Thai (`:lang(th)`)**: Sukhumvit Set, Leelawadee UI, Tahoma, Noto Sans Thai (with adjusted line-height for Thai tone marks).
- **Cyrillic / Latin / Vietnamese (`:lang(ru)`, `:lang(pl)`, `:lang(tr)`, `:lang(de)`, `:lang(vi)`, etc.)**: system UI sans with full diacritic coverage.
- Overflow-resilient utility rules (`min-width: 0`, `overflow-wrap: break-word`, flexible wrap support) protect buttons, tabs, and HUD chips against longer European strings (German, Russian, Polish, Spanish, Portuguese).

---

## 8. In-Game Guide, Walkthroughs & Contextual Help Localization (`src/core/guide/`)

The entire in-game Guide & Help experience reacts immediately to language switches across all 15 supported locales with **zero silent English fallback**:

- **Strict Compile-Time Coverage:** `GUIDE_LOCALE_BUNDLES: Record<SupportedLocale, GuideLocaleBundle>` (`src/core/guide/i18n.ts`) and `GUIDE_VISUAL_BUNDLES: Record<SupportedLocale, GuideVisualBundle>` (`src/core/guide/visualI18n.ts`) enforce non-partial TypeScript coverage across every locale bundle in `src/core/guide/locales/<locale>.ts` and `src/core/guide/visualLocales/<locale>.ts`.
- **Complete Player-Visible Coverage:**
  - **Visual-First Guide Center (`GuideCenterModal.tsx` + `GuideTopicVisual.tsx`):** All **17 topics** across **6 categories** lead with interactive visual diagrams or annotated real in-game screenshots (`public/assets/guide/*.png`), scannable quick steps, and a collapsed-by-default progressive disclosure panel (`More details & rules`) preserving *What It Does*, *Why It Matters*, *Key Rules*, and *Common Mistakes* in full. See `docs/VISUAL_GUIDE_DESIGN.md` for the complete visual mapping.
  - **Live Guided Walkthroughs (`GuidedWalkthroughOverlay.tsx`):** All **5 interactive walkthroughs** (**15 steps** total) with localized titles, step badges, instructions, tips, and navigation controls, plus localized completion toasts in `App.tsx`.
  - **Contextual Onboarding & Help Chrome:** All **6 window onboarding hints** (`work`, `development`, `products`, `ai_agents`, `studio`, `academy`) via `ContextualOnboardingHint.tsx`, window header Guide buttons (`GameWindowModal.tsx`), Demo objective guidance (`ObjectiveTracker.tsx` + `src/engine/objectives.ts`), Glossary explainer modal chrome (`GlossaryVideoModal.tsx`), and Academy top-level navigation tabs (`SkillAcademy.tsx`).
- **Layout & Overflow Protection:** Guide sidebar topic rows, `.vg-*` interactive visual cards, progressive disclosure toggles, bullet lists, walkthrough overlays, and contextual hint bars include `min-width: 0`, `overflow-wrap: anywhere`, and `flex-wrap: wrap` safeguards in `src/index.css` to support longer European and Slavic strings cleanly without clipping.

---

## 9. How to Add or Update a Locale / Translation Key

1. **Add a new UI key**:
   - Add the English string to `EN_UI` (and its TypeScript shape in `UiDictionary`) in `src/i18n/ui.ts`.
   - Add the Vietnamese string to `VI_UI` in `src/i18n/ui.ts`.
   - Add localized strings in the 13 locale files under `src/i18n/locales/*.ts`.
   - Any temporarily untranslated key automatically falls back to `EN_UI` without throwing or displaying a raw key.
2. **Add or update a Guide topic / visual diagram / walkthrough**:
   - Update `GuideTopicId` / `WalkthroughId` in `src/core/guide/types.ts`, base metadata in `src/core/guide/guideCatalog.ts` / `walkthroughs.ts`, visual schema in `src/core/guide/visualTypes.ts`, and every locale file in `src/core/guide/locales/*.ts` and `src/core/guide/visualLocales/*.ts` (TypeScript compilation enforces 100% parity across all 15 locales).
3. **Add a new locale**:
   - Add the BCP-47 code to `SupportedLocale` in `src/i18n/types.ts` and register metadata in `src/i18n/locales.ts`.
   - Create `src/i18n/locales/<locale>.ts` exporting a `LocaleBundle` and register it in `src/i18n/index.ts`.
   - Create `src/core/guide/locales/<locale>.ts` exporting a `GuideLocaleBundle` and register it in `src/core/guide/i18n.ts`.
   - Create `src/core/guide/visualLocales/<locale>.ts` exporting a `GuideVisualBundle` and register it in `src/core/guide/visualI18n.ts`.
   - Update `src/i18n/__tests__/localization15Locales.test.ts` and `src/core/guide/__tests__/guideLocalization15Locales.test.ts` and run tests + branding audit.
4. **Validation commands**:
   ```bash
   npx vitest run \
     src/core/guide/__tests__/guideLocalization15Locales.test.ts \
     src/i18n/__tests__/i18n.test.ts \
     src/i18n/__tests__/localization15Locales.test.ts \
     src/i18n/__tests__/multiCurrency.test.ts \
     src/i18n/__tests__/uiRenderSmoke.test.ts
   npm run audit:branding
   ```
