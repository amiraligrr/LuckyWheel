# Lucky Wheel — Random Decision & Fun Toolkit

<p align="center">
  <img src="assets/logo.png" width="160" alt="Lucky Wheel app icon" />
</p>

<p align="center">
  A fast, glassy Android randomization toolkit: weighted lucky wheel, dice, coin flip, random numbers, choice picker, team generator and more — <strong>Powered by ARION</strong>.
</p>

<p align="center">
  <a href="https://arion.amiraligrr.ir">ARION</a> · <a href="https://github.com/amiraligrr">GitHub</a>
</p>

---

## فارسی

**Lucky Wheel** یک اپلیکیشن اندروید سبک و مدرن برای قرعه‌کشی، انتخاب تصادفی و تصمیم‌گیری است. نسخه ۲ علاوه بر چرخونه شانس وزنی، جعبه‌ابزار کامل تصادفی، تم تاریک/روشن شیشه‌ای، پروفایل محلی، حساب ARION، همگام‌سازی ابری، دستاوردها، امتیازهای ARION، جدول امتیازات و پشتیبانی مرکزی را ارائه می‌دهد.

- **بدون ثبت‌نام اجباری:** همه ابزارها به‌صورت مهمان و آفلاین کار می‌کنند.
- **پروفایل محلی:** نام، نام خانوادگی و شماره موبایل اختیاری (تأییدنشده) فقط روی دستگاه ذخیره می‌شود.
- **ورود با حساب ARION:** OAuth 2.0 + OpenID Connect + Authorization Code + PKCE S256 با WebView داخلی برنامه (تا کد بازگشت مطمئن به برنامه برسد)؛ بدون ذخیره‌سازی client secret در APK.
- **همگام‌سازی ابری:** چرخونه‌ها، تاریخچه غیرحساس و تنظیمات به‌صورت local-first با صف آفلاین، revision، idempotency و حل تعارض last-write-wins همگام می‌شوند.
- **رکورد هر چرخش:** هر بار چرخاندن چرخونه یک رکورد کامل `wheel_spin` در ARION ثبت می‌کند (نام چرخونه، گزینه‌ها، برنده، وزن، احتمال، تعداد گزینه‌ها، مدت و JSON کامل گزینه‌ها) که در پنل مدیریت ARION قابل مشاهده است.
- **دستاوردها و امتیازها:** ۲۰ دستاورد واقعی که فقط توسط سرور ARION و بر اساس رویدادهای معتبر ارزیابی می‌شوند؛ امکان نمایش (Showcase) حداکثر ۵ دستاورد در پروفایل ARION.
- **تحلیل رفتار:** رویدادهای ساختاریافته ARION بدون ارسال نام، شماره تماس، محتوای کامل لیست‌ها یا توکن‌ها.
- **پشتیبانی مرکزی:** ساخت تیکت، مشاهده گفتگو، پاسخ و پیوست فایل از داخل برنامه.
- **تبلیغات خاموش و قابل فعال‌سازی از راه دور:** تپسل به‌طور کامل غیرفعال است (بدون init، درخواست، نمایش یا `AD_ID`)؛ در صورت نیاز از پنل ARION با کلید `tapsell_ads_enabled` و بدون انتشار نسخه جدید فعال می‌شود.
- **رابط ساده و تم تاریک:** تم تاریک پیش‌فرض، صفحه اصلی خلوت، ویرایش چرخونه با پیش‌نمایش زنده بالای صفحه و بارگذاری تنبل ابزارها برای سرعت بیشتر.
- **حفظ حریم خصوصی:** داده‌ها به‌صورت محلی ذخیره می‌شوند و نشان «Powered by ARION» فقط در بالای تنظیمات نمایش داده می‌شود.

---

## Features

### Onboarding & Identity
- Fast two-step onboarding (Welcome + Quick Profile) with guest, local-profile and ARION login paths
- Persistent anonymous installation identity
- Local profile: first name, last name, optional **unverified** mobile number (no OTP, no SMS, no email/password)
- Login with ARION using the official Android SDK (`ARIONIdentity`), PKCE S256, in-app WebView OAuth activity, secure token storage, refresh and logout/revocation
- Profile screen with clear account-type indicators and identity linking

### Randomization Tools
- **Lucky Wheel:** weighted probabilities with segment angles proportional to weight, exact landing animation, multiple wheels, templates (Default, Colorful, Minimal, Party, Dark Neon), color/weight editing, reorder, duplicate, delete, reset, share result and unified history
- **Dice Roller:** D4, D6, D8, D10, D12, D20, D100 with up to 10 dice, individual results, total and animation
- **Coin Flip:** Heads/Tails animation and repeated flips
- **Random Number:** min/max/count, unique or duplicate results, validation for invalid ranges and impossible unique requests
- **Choice Picker:** multi-line options, random pick, remove picked, save/reuse lists, transfer list directly to a Lucky Wheel
- **Team Generator:** participant list, team count, randomized team cards and regeneration (names never sent to analytics)
- **Yes / No**, **Random Card** (52-card deck) and **Random List Item Selector**
- Recently used tools and persisted tool drafts/config

### ARION Cloud, Achievements, Points & Support
- Local-first cloud sync for `settings`, `wheels` and `history` with stable IDs, per-user revisions, tombstones, conflict resolution and merge confirmation when linking a device to an existing cloud account
- Offline queue with automatic retry, sync status indicator and manual “Sync now”
- 20 server-evaluated achievements across Getting Started, Wheel Collection, Randomization Explorer, Returning User and ARION Connection
- Central ARION points (server-authoritative; no fake local points balance), points summary and history
- Leaderboards: Global / Lucky Wheel scope with All-time / Weekly / Monthly periods
- Achievement showcase selection (max 5 unlocked achievements) on the ARION profile
- Central support tickets with threaded messages, status, priorities and validated attachments
- ARION account avatar shown on Profile, refreshed directly from ARION (`/oauth/userinfo`) at launch, on resume, when opening Profile and via manual Refresh, with cache-busted avatar URLs and a local fallback when offline

### Experience
- Four-tab bottom navigation: Home, Tools, History, Profile
- Dark theme by default, with Light, Dark and System options and independent palettes (deep navy/purple dark theme, clean light theme)
- Persian RTL and English LTR with Vazirmatn/Inter typography (Latin-only Inter and Arabic+Latin Vazirmatn subsets)
- Simplified Home with wheel selector, quick theme toggle, clearly labeled Edit chip with an inline hint (“برای عوض کردن گزینه‌ها روی «ویرایش» بزنید” / “Tap Edit to change the wheel options”), open-wheel action, primary spin CTA and quick tools
- Editor sheets keep a live wheel preview visible above the bottom panel while adding/editing options or managing wheels
- Lazy-loaded tool screens, ARION sheets and info sheets for a smaller initial JS payload
- Branded launch intro: dark glassy splash with the Lucky Wheel logo, a “Powered by ARION” badge and a ~2-second loading progress bar before fading into onboarding or Home
- Glassy motion system: frosted sheets/dialogs/nav/toasts, gradient sheen on the primary CTA and sheets, spring sheet/modal transitions, wheel glow and hub pulse, animated active nav pill; solid-color fallback when backdrop blur is unavailable
- Reduced-motion support (CSS and Framer Motion), safe-area support, haptic feedback and Android system bars that follow the in-app light/dark theme
- Unified history with tool filters and per-day grouping
- Exact ARION attribution shown only at the top of Settings (Home and Profile stay clean)

---

## Tech Stack

| Layer | Technology |
|---|---|
| UI | React 19, TypeScript, Vite 8 |
| Styling | Tailwind CSS 4 + custom glass/theme CSS system |
| Animation | Framer Motion + Web Animations API + CSS animations |
| Icons | Lucide React |
| Mobile shell | Capacitor 8.6.2 |
| Android | Java/Kotlin bridge, Gradle 8.14.3, AGP 8.13.0 |
| Android SDK | minSdk 24, compileSdk/targetSdk 36 |
| ARION | Official ARION Android SDK 1.0.0 (`android/app/libs/arion-sdk.aar`) |
| Ads | Tapsell Mediation (disabled by default, gated by ARION remote config `tapsell_ads_enabled`) |
| Tests | Vitest |
| Persistence | `localStorage` v2 (`lucky-wheel.data.v2`) with transparent v1 migration |

---

## Project Structure

```text
.
├── src/
│   ├── components/          # Tabs, onboarding, tools, sheets, dialogs, UI primitives
│   ├── lib/                 # Wheel math, random tools, storage/migration, sync, ARION bridge,
│   │                        # analytics, achievements, presets, i18n
│   ├── native/              # Capacitor ARION + Tapsell bridge declarations
│   ├── App.tsx              # Application shell, state, sync and ARION orchestration
│   ├── main.tsx             # Entry point + native shell configuration
│   └── styles.css           # Light/dark design system
├── public/                  # Shared web icons + ARION logo
├── assets/                  # Source app icon for Android asset generation
├── android/
│   ├── app/
│   │   ├── libs/arion-sdk.aar
│   │   └── src/main/java/wheel/amiraligrr/app/
│   │       ├── LuckyWheelApp.java     # ARION.initialize(...) once per process
│   │       ├── MainActivity.java      # OAuth redirect handling (singleTask)
│   │       ├── ArionPlugin.java       # Capacitor bridge to ARION SDK
│   │       ├── ArionOAuthActivity.java # In-app WebView OAuth flow
│   │       └── TapsellBannerPlugin.java # Dormant unless remote config enables ads
│   └── ...
├── index.html
├── capacitor.config.ts
├── package.json
└── vite.config.ts
```

---

## ARION Integration

- **App name:** Lucky Wheel
- **Package:** `wheel.amiraligrr.app`
- **App ID:** `app_351906232ed8`
- **Base URL:** `https://arion.amiraligrr.ir/api/v1`
- **Public client key:** embedded via `BuildConfig.ARION_API_KEY` (safe public key; override with `ARION_API_KEY` in `android/local.properties`)
- **OAuth redirect URI:** `arion-wheel.amiraligrr.app://oauth/callback`
- **Enabled modules:** analytics, records, our_apps, ads, remote_config, branding, error_reports, cloud_sync

The ARION SDK source lives in the [ARION repository](https://github.com/amiraligrr/ARION); the compiled release AAR is vendored at `android/app/libs/arion-sdk.aar` so this repository builds standalone.

### Spin Records (`wheel_spin`)

After every completed wheel spin, the app writes a structured ARION record to the production `wheel_spin` schema (schema id 4):

| Field | Description |
|---|---|
| `wheel_id`, `wheel_name`, `wheel_type` | Wheel identity and type |
| `winner`, `winner_weight`, `probability` | Winning option and its weight/probability |
| `weighted`, `option_count`, `total_weight` | Spin metadata |
| `spin_number`, `duration_ms` | Spin sequence and animation duration |
| `options` | JSON array of all options with names, weights and colors |

Records are tied to the installation/user and can be inspected in the ARION Owner Dashboard under Dynamic Data (human-readable summary with option table and collapsible raw JSON).

### Cloud Sync Design

The app is local-first. Signed-in ARION users sync three non-sensitive collections through `POST /api/v1/sdk/sync`:

- `settings` — item `app` (`language`, `theme`)
- `wheels` — each saved wheel by stable `wheel.id`
- `history` — each history entry by stable `entry.id`

Behavior:

- Pending changes are queued locally and pushed in batches of ≤ 100.
- Server stores items per `(application, ARION user, collection, item_id)` with a monotonically increasing per-user `revision`; pulls are incremental (`since`).
- Conflict resolution is last-write-wins on the entity `updated_at` timestamp; rejected incoming changes are returned in `conflicts` so the device converges.
- Deletions create tombstones and are propagated incrementally.
- Linking a device to an existing cloud account prompts the user to **merge local data** or **use cloud data** before overwriting anything.
- Local-only data (local profile phone number, choice lists, team drafts, stats) is not uploaded to cloud sync or analytics.
- The server-side implementation and SDK extensions live in the ARION repository (`CloudSyncService`, `SdkController::sync`, `GamificationService` showcase/backfill, `ARIONIdentity.syncCloud`, etc.).

### Achievements & Points

All 20 achievements are defined in ARION production for Lucky Wheel and evaluated server-side from ingested events (client point values are never trusted; idempotency keys prevent duplicate awards; daily limits and rate limits are enforced server-side). Local achievement progress is a preview only; official unlock status and points come from `GET /me/achievements` and `GET /me/points`.

| Achievement | Event rule | Points |
|---|---|---:|
| First Spin | `wheel_spin_completed` ×1 | 10 |
| First Wheel | `wheel_created` ×1 | 15 |
| First Choice | `random_choice_generated` ×1 | 10 |
| First Roll | `dice_rolled` ×1 | 10 |
| Coin Explorer | `coin_flipped` ×1 | 10 |
| Wheel Creator | `wheel_created` ×5 | 25 |
| Wheel Collector | `wheel_created` ×10 | 50 |
| Color Designer | `wheel_edited` (`change_type=appearance`) | 15 |
| Wheel Variety | `wheel_template_used` (`distinct_templates>=3`) | 25 |
| Big Decisions | `wheel_edited` (`option_count>=10`) | 20 |
| Dice Explorer | `dice_rolled` (`dice_types_used>=3`) | 20 |
| Number Master | `random_number_generated` (`total_results>=20`) | 25 |
| Team Builder | `team_generated` (`team_generations_total>=5`) | 25 |
| All Tools Explorer | `tool_used` (`distinct_tools_count>=8`) | 50 |
| Welcome Back | `daily_active` (`distinct_days>=2`) | 10 |
| Regular Visitor | `daily_active` (`distinct_days>=5`) | 30 |
| Explorer | `daily_active` (`distinct_days>=10`) | 50 |
| Connected | `arion_login_completed` ×1 | 25 |
| Cloud Ready | `cloud_sync_completed` ×1 | 30 |
| Ecosystem Member | `cloud_sync_completed` ×1 + achievement from another connected app | 50 |

When an installation links to an ARION account, the backend backfills evaluation of that installation's already-ingested events so legitimate prior milestones (e.g. First Spin) unlock without replaying or faking activity.

### Analytics Events

Events are sent through the ARION SDK (offline SQLite queue, batched, idempotent) and visible in the ARION Owner Dashboard:

- Identity/onboarding: `app_first_open`, `onboarding_started`, `onboarding_completed`, `onboarding_skipped`, `quick_profile_created`, `arion_login_started`, `arion_login_completed`, `arion_logout`, `cloud_sync_started`, `cloud_sync_completed`, `cloud_sync_failed`
- Wheel: `wheel_opened`, `wheel_created`, `wheel_edited`, `wheel_saved`, `wheel_deleted`, `wheel_spin_started`, `wheel_spin_completed`, `wheel_result_shared`
- Dice: `dice_opened`, `dice_rolled`, `dice_batch_rolled`
- Other tools: `coin_flipped`, `random_number_generated`, `random_choice_generated`, `team_generated`, `yes_no_generated`, `card_picked`, `list_item_picked`
- Achievements/engagement: `achievement_progress_updated`, `achievement_unlocked`, `achievement_showcased`, `tool_used`, `wheel_template_used`, `daily_active`

Events include only structured non-sensitive properties (IDs, counts, ranges, durations, results). Full names, phone numbers, participant names, full private list contents and tokens are never sent.

---

## Requirements

- Node.js 20+ and npm 10+
- JDK **21** (Capacitor 8 requires Java 21 source release)
- Android SDK with API 36 and build-tools 36
- Gradle 8.14.3 (or use the Android wrapper)

---

## Getting Started

```bash
npm install
npm run dev
```

Open the Vite URL in a browser. The web build does not render Tapsell ads and ARION native features (login/cloud/achievements/records) are only active in the Android build.

---

## Build the Web App

```bash
npm run typecheck
npm test
npm run build
```

The web output is written to `dist/`.

---

## Build Android

Capacitor needs the web build first:

```bash
npm run build
npx cap sync android
cd android
./gradlew assembleDebug
```

Set `JAVA_HOME` to a full JDK 21:

```bash
export JAVA_HOME=/path/to/jdk-21
export PATH="$JAVA_HOME/bin:$PATH"
```

Debug APK:

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

Release build (requires `android/keystore.properties` and keystore, both git-ignored):

```bash
cd android
./gradlew assembleRelease
./gradlew bundleRelease
```

Outputs:

```text
android/app/build/outputs/apk/release/app-release.apk
android/app/build/outputs/bundle/release/app-release.aab
```

---

## Configuration

### Tapsell (disabled, remote-gated)

Create `android/local.properties` locally (git-ignored):

```properties
sdk.dir=/path/to/Android/Sdk
TAPSELL_MEDIATION_APP_ID=YOUR_MEDIATION_APP_ID
TAPSELL_BANNER_ZONE_ID=YOUR_BANNER_ZONE_ID
ARION_API_KEY=arion_pk_YOUR_PUBLIC_KEY
ARION_BASE_URL=https://arion.amiraligrr.ir/api/v1
```

A template is available at `android/local.properties.example`. The build defaults to the Lucky Wheel production public key/base URL when `ARION_*` values are omitted.

Tapsell is **off by default and completely dormant** in v2:

- remote config key `tapsell_ads_enabled` (default `false`, production value `false`) gates everything; the app reads it via `arion.getConfigBool` on launch/resume;
- no Tapsell initialization, no ad request, no banner display and no `AD_ID` collection while disabled;
- `AndroidManifest.xml` sets `ir.tapsell.mediation.AUTO_INIT=false`, removes Tapsell's `InitProvider` with `tools:node="remove"` and removes `com.google.android.gms.permission.AD_ID`;
- `TapsellBannerPlugin.java` only calls `Tapsell.initialize(...)` when the remote flag is later enabled from the ARION admin panel, and `AdsSlot` only mounts when the flag is true.

When enabled from the ARION admin panel, the banner behavior remains:

- one request per app session;
- no automatic retry after failure;
- native `BannerContainer` rendered below the WebView;
- hidden on onboarding, tools, sheets and result screens;
- the banner is destroyed with the activity;
- unfilled/failed requests leave no blank reserved strip.

Never commit real Tapsell credentials, ARION owner/admin credentials, keystores or signing passwords.

### Release Signing

Create `android/keystore.properties` locally:

```properties
storeFile=keystore/your-release.keystore
storePassword=YOUR_STORE_PASSWORD
keyAlias=YOUR_KEY_ALIAS
keyPassword=YOUR_KEY_PASSWORD
```

A template is available at `android/keystore.properties.example`.

---

## Tests & Verification

```bash
npm test          # 20 Vitest tests (wheel math, storage sanitization, v1→v2 migration, cloud sync wire format)
npm run typecheck # TypeScript strict check
npm run build     # Vite production build
```

Verified during the v2 upgrade:

- TypeScript strict check passes; Vitest 20/20; Vite production build succeeds with lazy-loaded tool/ARION chunks and trimmed font subsets.
- Debug APK builds successfully with JDK 21 and installs/runs on a Genymotion Android 15 device.
- Onboarding (welcome, quick profile with phone/name/last-name order, skip), local profile persistence, dark/light theme switching, bottom navigation, Home, Tools, History, Profile, wheel spin/result modal, dice rolling with multiple dice, Yes/No and achievements local preview were exercised on the Genymotion device.
- Editor sheets were verified in light and dark themes: the live wheel preview stays visible above the bottom panel while listing/editing options and managing wheels; Home was verified simplified with theme toggle, Edit chip + inline hint, open-wheel action, primary spin CTA and quick tools.
- Glassy animation polish was verified in light/dark screenshots (Home, WheelScreen, editor sheets, Settings, result modal, confirm dialog) and on the Genymotion Android 15 device: backdrop blur, gradient sheen, spring sheet/modal transitions, result particles, wheel glow/hub pulse and animated active nav pill render correctly with no console errors.
- Launch intro was verified in browser timelines and on the Android 15 device: the dark splash transitions into the branded Lucky Wheel / “Powered by ARION” intro with the loading progress bar, then fades into onboarding or Home; early theme bootstrap prevents light-theme flashes.
- Android 15 system bars were verified in both themes: the status/navigation bar background and icon appearance follow the selected dark or light app theme.
- ARION SDK connects to production (`connected`, SDK 1.0.0) with all 8 modules reported including `cloud_sync`; events (`app_open`, `session_start`, `onboarding_*`, `wheel_spin_started/completed`, `dice_rolled`, `tool_used`, etc.) are delivered to the ARION dashboard.
- In-app WebView ARION login was verified end-to-end on production with a test user (login page renders, credentials accepted, OAuth consent created, `last_login_at` set, app returns to `MainActivity`, Profile shows signed-in state). Cancelling the login (system back / close) returns to Profile with a cancelled toast, resets the loading state and leaves the user signed out.
- ARION profile refresh was verified on the Android 15 device: `refreshUser` hits production `/oauth/userinfo`, the header avatar loads from the ARION-hosted URL with a cache-busting revision, Profile shows the ARION account avatar without extra personal details, and the manual Refresh button shows its loading state and success toast; missing link-only fields fall back to the cached profile without rendering `null`.
- Cloud sync push/pull was verified against the production ARION backend with snake_case wire payloads (`item_id`, `updated_at`), applying pending settings/wheels/history changes and showing synced state in Profile.
- Every completed spin writes a production `wheel_spin` record with full option details (verified records in the ARION Owner Dashboard / records API).
- Tapsell is confirmed dormant on launch: no Tapsell init/request logs, remote config `tapsell_ads_enabled` resolves to `false`, and the merged debug manifest contains no Tapsell `InitProvider` or `AD_ID`.
- ARION owner panel dynamic-data records UI renders human-readable summaries and option tables with raw JSON preserved in a collapsed section; deployed to production.
- ARION backend changes were tested end-to-end on the local development stack (125/125 identity/OAuth/gamification/support checks plus cloud sync push/pull/idempotency/conflict/tombstone, achievement unlock and featured-achievement validation) and deployed to production (`010_cloud_sync_showcase.sql` applied, OpenAPI 166/166 routes in sync).

---

## Local Data and Privacy

- All wheels, items, history, saved lists, tool state, stats and settings are stored in `localStorage` under `lucky-wheel.data.v2`; existing v1 data (`lucky-wheel.data.v1`) is migrated transparently (wheels, history, language).
- No mandatory account, login, server or cloud database is used.
- Optional ARION sync stores only settings, wheels and non-sensitive history entries for the signed-in ARION user.
- No analytics or user-tracking backend is implemented by this app itself; ARION analytics/achievements are used only through the official SDK.
- History can be cleared locally and, when signed in, deletions are queued for cloud sync.
- Uninstalling the app removes local data.
- Tapsell is disabled and dormant by default; if enabled later from the ARION admin panel, Tapsell may receive the device advertising identifier and technical information required to serve a banner ad, subject to Tapsell's privacy policy.
- The app's Privacy and Terms text is available in-app under Settings.

Android permissions are limited to app functionality:

- `INTERNET` (ARION SDK)
- `com.google.android.gms.permission.AD_ID` is explicitly removed via `tools:node="remove"`
- Tapsell's `InitProvider` is removed and `AUTO_INIT=false` while ads are disabled

No location, camera, microphone or storage permission is requested.

---

## Design

- Deep navy/purple dark theme (`#090B14` background, `#171A2B` surfaces, violet/cyan accents) is the default for new installs; light theme (`#F7F8FC` / `#FFFFFF`) is independently designed and selectable in Settings or via the Home header toggle
- Simplified layout: clean Home (wheel selector, quick theme toggle, labeled Edit chip with inline hint, open-wheel action, spin CTA, quick tools), Tools, History and Profile without duplicated stats/recent tools on Home
- Editor sheets for options and wheels use a live wheel preview above the bottom panel, with sticky primary footer actions
- Consistent button hierarchy: primary violet gradient CTA, secondary surface buttons, soft-accent footer actions and destructive red icons
- Vazirmatn for Persian and Inter for Latin text (trimmed font subsets), full RTL/LTR support
- Branded dark launch intro with the Lucky Wheel logo, “Powered by ARION” glass badge, animated entrance and a ~2-second gradient loading bar; native splash uses the matching `#090B14` background
- Glass surfaces with moderate backdrop blur on sheets, dialogs, bottom navigation and toasts, gradient highlights and sheen sweeps, spring sheet/modal transitions and animated wheel glow; solid-color fallback when backdrop blur is unsupported
- Lazy-loaded tool screens and ARION/info sheets reduce the initial bundle
- Reduced-motion preferences respected in both CSS animations and Framer Motion transitions
- Android system bar colors and icon appearance follow the in-app light/dark theme

---

## Branding

Shown only at the very top of **Settings** (not on Home or Profile):

```text
Powered by ARION
Amiraligrr Resource & Infrastructure Operations Network
founded by Amiraligrr , for everyone , everywhere
```

---

## Status / Limitations

- Version: `2.0.0` (`versionCode 2`), same package `wheel.amiraligrr.app`
- ARION App ID: `app_351906232ed8`
- Tapsell is disabled by default and remote-gated via `tapsell_ads_enabled`; the legacy Tapsell dependency (`1.4.0-alpha04`) remains packaged but dormant so it can be enabled from the ARION admin panel without an app update.
- In-app WebView ARION login, cloud sync, achievements, points, support and `wheel_spin` records were verified against the production ARION backend with a production test account.
- Release APK/AAB outputs are intentionally not committed.
- A public Privacy Policy URL and store screenshots are publication prerequisites and are not included in this repository.

---

## Credits

Made by **Amiraligrr**.

**Powered by ARION** — Amiraligrr Resource & Infrastructure Operations Network.

founded by Amiraligrr , for everyone , everywhere.

GitHub: <https://github.com/amiraligrr>

---

## License

No license is granted by this repository. All rights are reserved by the author unless a separate license is added.
