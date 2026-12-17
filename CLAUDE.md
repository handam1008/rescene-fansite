# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Unofficial RESCENE (리센느) fan site at https://www.rescene-fans.site (`SITE_URL` in `src/lib/site-url.ts`). It is not affiliated with the agency. Code comments, commit messages and UI copy are in Korean. Every user-facing string exists in ko / ja / en.

## Site goal

The site's long-term goal is **"리센느에게 닿는 날까지"**: for RESCENE themselves to notice the site. When choosing features or writing copy, prefer things that gather fan participation into something that can reach the members (rolling papers, cheer notes, vote drives, overseas fans joining). Keep public copy as cheering ("닿는 날까지"), never as a demand ("언급해 주세요"). The goal is shown on the home page by `components/SiteGoalCard.tsx`.

## Commands

```bash
npm run dev            # dev server, http://localhost:3000
npm run build          # production build (also type-checks)
npm start              # serve the build (PORT=3311 npm start to pick a port)
npm run lint           # eslint (flat config, eslint-config-next)
npx tsc --noEmit -p .  # type-check only, much faster than a build
npx eslint <file>      # lint one file
```

There is no test suite. Verify changes with `tsc`, `eslint` and `npm run build`. For UI changes, run the build and take a Playwright screenshot. Playwright is preinstalled in the cloud container; mock the `**/rest/v1/rpc/**` requests when you don't want to hit the real DB.

Stack: Next.js 15 App Router, React 19, Tailwind v4, Supabase, Vercel. Vercel deploys `main` automatically on merge. The region is `hnd1`, and the crons are in `vercel.json`.

## Architecture

### Two kinds of content
- **Editorial data lives in code** under `src/data/*.ts`: comeback, songs, votes, schedule, members, news banner, balance-game questions, quick poll, pokedex set descriptions, supporters, titles. Editing these files and deploying is how site content changes.
  - Dates are always written as `"YYYY-MM-DDTHH:mm:ss+09:00"`.
  - "Today" logic (daily votes, balance game, attendance) is computed in KST with `Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" })`.
  - Items expire on their own through `until` or end dates. Don't delete them by hand.
- **Community data lives in Supabase**: profiles, posts, comments, photocard catalog and collections, notifications, quiz, attendance and EXP, push subscriptions, balance comments, and more. Read it through `src/lib/*.ts` helpers, e.g. `community.ts`.

### Supabase
- Three clients:
  - `src/lib/supabase/server.ts`: cookie session for server components and actions. `getCurrentUser()` returns `isAdmin`, ban info and more.
  - `client.ts`: the browser client.
  - `public.ts`: cookieless, for statically cached pages such as the home page.
- `src/middleware.ts` refreshes the session only on the routes listed in its matcher.
- **Schema changes are numbered SQL files** in `supabase/migrations/NNNN_name.sql`. Each must be idempotent: `if not exists`, `create or replace`, `drop policy if exists`. Each starts with a Korean header comment. Number new files sequentially.
  - Production is changed only by running that file. Test it first inside `begin; … rollback`.
  - Deploy order: apply the migration **before** merging code that reads new columns, or pages that select the column will error.
- Security model:
  - RLS is on everywhere.
  - Writes that need validation go through `security definer` RPCs with `set search_path = ''`. They check `public.is_admin()`, `public.is_banned()` and rate limits, then `revoke ... from public, anon` and `grant` to the needed roles.
  - New tables get Supabase default grants. Revoke what isn't needed.
- `profiles` has **column-level select grants**. Always select `PROFILE_COLUMNS` from `src/lib/profile-columns.ts`. `select("*")` on profiles fails because ban fields are hidden. A new public profile column needs a `grant select (col)` and an addition to `PROFILE_COLUMNS`.
- EXP is awarded only through `public.add_exp(user, kind, amount, ref, day)`. It is idempotent on `(kind, ref)` and limited by the `exp_events_kind_check` constraint. Adding a kind means updating that constraint.
- Storage buckets are named in `src/lib/supabase/env.ts`:
  - `pc-catalog` (public catalog images)
  - `pc-proofs` (private proof photos)
  - `post-images`, `post-videos`
  - File access goes through `lib/files.ts` (browser: `fileStore(supabase, bucket)`) and `lib/files-server.ts` (server actions), never `supabase.storage` directly. When `NEXT_PUBLIC_FILES_URL` is set they use Cloudflare R2 (`lib/r2.ts`, `/api/files` signs uploads and mirrors the storage RLS); otherwise Supabase Storage. Setup: `docs/r2-setup.md`.

### i18n
- The locale comes from the `lang` cookie (`src/i18n/config.ts`). `src/middleware.ts` rewrites every page request to `/{locale}/...` (the URL bar keeps `/songs`), and all routes live under `src/app/[locale]/`. This lets public pages be prerendered per locale (ISR) instead of rendering on every visit, which keeps Vercel CPU low. Rules:
  - Every page, layout and `generateMetadata` starts with `await setRequestLocale(params)` (`@/i18n/server`). If it's missing, `getI18n()` falls back to reading the cookie, which silently makes that page dynamic again.
  - Client components use `usePathname` from `@/lib/use-pathname`, never from `next/navigation`. The Next one returns `/ko/songs` on prerendered pages and causes hydration errors.
  - Server actions use `revalidateLocalized(path)` from `@/lib/revalidate`, not `revalidatePath`, so all three locale copies are refreshed.
  - `/ja/...` and `/en/...` are real public URLs (served as-is, and they set the `lang` cookie) so Google indexes the Japanese and English versions; `/ko/...` 308-redirects to the unprefixed path. Pages set `alternates: await localeAlternates("/path")` from `src/lib/seo.ts` (canonical + hreflang), and the sitemap lists all three locales.
  - Short `unstable_cache` windows in `src/lib/community.ts` shorten the revalidate time of every page that uses them. Keep them at 5 minutes or more.
- Messages are split by screen area in `src/i18n/messages/*.ts`. Each file exports `{ ko, ja, en }`, typed as `typeof ko`, so a missing key fails type-checking. All files are spread into one dictionary in `messages/index.ts`, so register new files there.
- Server components use `await getI18n()` → `{ m, locale }`. Client components use `useI18n()`. Interpolation uses `fmt(str, { n })` from `@/i18n/config`.
- Admin-only screens (`/admin`) are Korean-only.

### Notable cross-cutting pieces
- **Push notifications**
  - Pieces: `src/lib/push.ts` (web-push and a service-role client), `public/sw.js` and `PushToggle`.
  - `/api/cron/vote-reminder` runs morning (`?slot=morning`) and evening, authenticated with `CRON_SECRET`.
  - `/api/push/notify` is called by a pg_net trigger on `notifications` insert (migration 0040). It sends each notification once, only if it is less than 10 minutes old.
  - Required env vars: `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`.
- **Board** (`/board`, labeled "갤러리" in the UI)
  - Notices are posts with `is_notice = true`. Only admins can set it; a trigger enforces this.
  - Categories live in `src/data/board-categories.ts`.
  - Titles are auto-translated (`src/lib/translate.ts`).
  - The post page `/board/[id]` is ISR (`revalidate = 600`, read with the cookieless `getPublicPost`). Per-viewer parts (vote state, owner/admin buttons, reply/delete, comment box) are client components in `components/PostViewerParts.tsx` using `useViewer()` from `lib/viewer.ts`. Anything that changes a post must call `revalidateLocalized(`/board/${id}`)` (client-side edits call the `refreshPost` action). Hidden posts 404 publicly.
- **Nickname rendering** goes through `components/Nickname.tsx`, which shows the admin badge, titles from `profile-titles`/`titles.ts` (including 💎 supporter from `data/supporters.ts`), and the country flag.
- **Anonymous one-tap votes**: the home balance game uses `cast_quick_vote` / `quick_poll_results` (migration 0017), keyed by question id with a per-browser voter UUID (`lib/poll-voter.ts`). Balance-game question order equals date order from `BALANCE_START`. Insert at the right position and never change an existing `id`.
- **Dark mode**: `<html data-theme="dark">` swaps the color variables in `globals.css` (set before paint by `THEME_INIT_SCRIPT` in `ThemeToggle.tsx`; falls back to the OS setting). Use `bg-surface`, not `bg-white`, for card and input backgrounds. Text on a hard-coded light background (`bg-[#fff…]`) needs a `dark:` override.
- **Per-browser state** (read posts, new-post badge, poll choices, prompts) uses `localStorage`. Every access is wrapped in try/catch.

## Content rules

- **Numbers:** don't present unverified numbers or records as fact. Keep the wording of a record as its source states it, e.g. a "girl group" record is not an "idol" record.
- **Lyrics:** never add full song lyrics. Fanchant pages carry only the chant calls with short cues.
- **Images:** no copyrighted photos uploaded without permission. Pokedex images are member uploads with consent.
- **Privacy:** when a feature stores new user data, update `src/app/privacy/page.tsx` in the same change.
