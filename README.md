# VolunteerProof

**Make volunteer contributions verifiable.** VolunteerProof is a responsive React + Supabase pilot for recording volunteer work, collecting consent, reviewing contributions, and sharing a privacy-limited verification page.

## What is included

- Responsive light-theme dashboard with animated cards and mobile navigation.
- Contribution capture: task, organization, category, date, hours, description, evidence reference and explicit consent.
- Supervisor review queue with approve / request-changes workflow and reviewer-only access.
- Shareable public verification page. The public payload uses a strict allow-list: title, organization, category, date, hours, status and description only.
- Revocation-ready share-link records (`revoked_at`) and database function that refuses revoked or expired links.
- Volunteer / reviewer / admin role model, Supabase Row Level Security policies and server-side role checks in SQL policies.
- Audit event table and database trigger for contribution create/update/status changes.
- Vitest unit tests for public-field allow-listing, consent and approval rules.
- Demo mode when Supabase environment variables are not configured. Demo records are in-memory and reset on refresh.

## Requirements

- Node.js 18.18+ (Node 20 LTS recommended)
- npm 9+
- A Supabase project for persistent auth, database and public verification links

## Run locally

```bash
npm install
cp .env.example .env
npm run dev
```

Open the local URL printed by Vite. Without Supabase configuration, the UI runs in demo mode. Use the role selector in the top-right to preview the Volunteer, Reviewer and Admin experiences.

## Supabase setup

1. Create a Supabase project.
2. Open **Project Settings → API** and copy the Project URL and `anon` / publishable key.
3. Copy `.env.example` to `.env` and set:

   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_KEY
   ```

4. In the Supabase SQL Editor, run all of `supabase/schema.sql`.
5. In **Authentication → Providers**, enable Email authentication. Configure email confirmation and password rules to suit your deployment.
6. Create a test user using the app's sign-up page. The trigger creates a volunteer profile.
7. Promote a trusted test supervisor from the SQL Editor:

   ```sql
   update public.profiles
   set role = 'reviewer'
   where id = 'AUTH_USER_UUID';
   ```

   Only perform role assignment from a trusted admin environment. Do not add a public role-editing endpoint or allow users to set their own role.

8. For production, configure your Supabase Auth site URL and redirect URLs to include your deployed domain and local development URL.

## Security and privacy notes

- **Never commit `.env`.** The browser uses only the Supabase anon/publishable key. Never put a Supabase `service_role` key, database password, JWT secret or other server secret in a `VITE_*` variable.
- Enable RLS on every table. The supplied SQL enables RLS and adds policies for volunteer ownership and reviewer/admin permissions.
- The public verification RPC returns only an explicit field allow-list. It never returns evidence references, volunteer email, reviewer notes, profile IDs or internal audit details.
- Public pages require an approved contribution, consent, a live share token, and a non-expired link.
- Store uploaded evidence in a **private** Supabase Storage bucket if you add file uploads. Do not use public buckets for personal evidence. Generate short-lived signed URLs for authorized reviewers and validate access server-side.
- Collect only evidence necessary for review. Obtain consent before collecting or sharing. Define a retention/deletion policy with participating organizations.
- The pilot's SQL creates a `revoked_at` field and the public RPC enforces it. Add a dedicated revoke-link UI/action before production launch; never expose raw table updates to anonymous users.
- Audit trigger records contribution mutations. For high-assurance production use, add immutable audit protections (deny update/delete to all client roles), log share-link create/revoke events in trusted server-side functions, and retain logs according to your policy.
- The client demo role switch is **for preview only**. In a configured environment, the displayed role is loaded from `profiles`; real authorization is enforced by RLS. Do not use a client-side role selector as a security boundary.
- Add rate limits / abuse controls for public token lookups, monitor Supabase logs, and consider token expiration for public links.

## Important pilot implementation notes

This starter includes working UI flows and the database security foundation. The demo dataset is intentionally local and ephemeral. To complete a production rollout, wire the contribution list and review queue to Supabase queries, persist reviewer notes and timestamps, implement private Storage uploads, and add a dedicated revoke-link action that updates `verification_links.revoked_at` through an authenticated policy or Edge Function. The public verification page already calls `get_public_verification` for non-demo tokens.

The current `App.jsx` uses local state to make the pilot immediately explorable. For a production deployment, load contributions using the authenticated user's ID (and reviewer scope), subscribe to updates if needed, and treat Supabase responses as the source of truth. Do not rely on client-side filtering or demo state for authorization.

## Scripts

```bash
npm run dev           # local development
npm run build         # production build
npm run preview       # preview production build
npm test              # Vitest test suite
npm run test:watch    # watch tests
npm run test:coverage # coverage (install a coverage provider if you enable this script)
```

## Project structure

```text
volunteerproof/
├── src/
│   ├── components/       # Sidebar, topbar, status badges, modal, stat cards
│   ├── lib/              # Supabase client, demo data, verification helpers
│   ├── pages/            # Dashboard, contributions, reviews, audit, settings, auth, public page
│   ├── test/             # Vitest setup
│   ├── App.jsx
│   ├── main.jsx
│   └── styles.css
├── supabase/
│   └── schema.sql        # Tables, triggers, RLS, public allow-list RPC
├── .env.example
├── index.html
└── vite.config.js
```

## Tests

The helper tests verify:
- Whole and fractional hour formatting.
- Only approved + consented records qualify for sharing.
- Public verification serialization omits private fields.

Run with `npm test`.

## Build and deploy

```bash
npm run build
```

Deploy the generated `dist/` directory to Vercel, Netlify, Cloudflare Pages or another static host. Set the two public Supabase environment variables in the host's environment configuration. Configure the Supabase Auth redirect URLs for the production domain.

## License

Choose and add a license before distributing this project.
