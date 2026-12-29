# VolunteerProof

**Make volunteer contributions verifiable.**

VolunteerProof is a responsive volunteer contribution verification platform built with **React, Vite, and Supabase**. It helps volunteers record their contributions, submit supporting evidence, obtain supervisor approval, and share trusted verification pages with organizations or other interested parties.

The platform provides separate experiences for volunteers, reviewers, and administrators, with role-based access, contribution tracking, review workflows, audit history, and privacy-conscious public verification.

## Features

### 1. Role-based dashboards

VolunteerProof supports three application roles:

- **Volunteer:** Records contributions, submits evidence, tracks review progress, and shares approved contributions.
- **Reviewer:** Reviews submitted contributions, approves work, requests changes, and accesses contribution review history and audit information.
- **Admin:** Accesses the administrative dashboard, oversees platform activity, and manages reviewer access.

Each role has its own navigation and permissions. Administrative and reviewer features are restricted to authorized accounts.

### 2. Contribution management

- Create and manage volunteer contribution records.
- Record contribution title, organization, category, date, hours, and description.
- Include supporting evidence references.
- Collect explicit consent before sharing verification information.
- Track contribution status throughout the review process.
- View contribution history and updates.

### 3. Supervisor review workflow

- Dedicated reviewer dashboard and review queue.
- View submitted contribution details.
- Approve contributions or request changes.
- Add reviewer feedback and notes.
- Record reviewer identity and review timestamps.
- Restrict review functionality to authorized reviewers and administrators.

### 4. Admin dashboard and reviewer management

Administrators have access to additional platform management features, including:

- Dedicated administrative dashboard.
- Overview of platform contributions and activity.
- Reviewer management.
- Administrative access to review and audit sections.
- Role-based navigation and access restrictions.
- Separation of administrative permissions from normal volunteer accounts.

New accounts receive the default volunteer role. Reviewer and administrator roles must be assigned through a trusted administrative process, not through public self-registration.

### 5. Public verification

Approved and consented contributions can be shared through unique verification links.

The public verification page displays only approved, permitted information:

- Contribution title
- Organization
- Category
- Date
- Hours
- Description
- Verification status

Public verification uses the Supabase `get_public_verification` database function rather than exposing contribution tables directly.

Verification links support:

- Unique share tokens.
- Revocation through `revoked_at`.
- Optional expiration through `expires_at`.
- Validation that the associated contribution is approved.
- A restricted public response that excludes private information.

### 6. Audit history

- Audit events record contribution-related activity.
- Database triggers track contribution creation, updates, and status changes.
- Authorized reviewers and administrators can access audit information.
- Audit history supports accountability and contribution tracking.

### 7. Authentication and database security

- Supabase Authentication.
- User profiles and role management.
- PostgreSQL database persistence.
- Row Level Security (RLS).
- Volunteer ownership restrictions.
- Reviewer and administrator permissions.
- Database-level validation and authorization policies.

### 8. Responsive user interface

- Responsive desktop and mobile layouts.
- Light-theme interface.
- Animated dashboard cards.
- Role-aware sidebar navigation.
- Contribution status badges.
- Organized dashboards, review pages, and settings.
- Responsive navigation and accessible interface elements.

### 9. Demo mode and testing

- Demo mode when Supabase environment variables are not configured.
- Sample records for exploring the application.
- Role previews for Volunteer, Reviewer, and Admin.
- Vitest unit tests for verification and consent-related logic.

Demo data is stored locally in application state and resets when the page is refreshed. Demo mode is intended for previewing the interface, not for persistent contribution management.

---

## Technology Stack

| Technology | Purpose |
|---|---|
| React | Frontend application |
| Vite | Development server and build tool |
| JavaScript | Application logic |
| Supabase Auth | Authentication |
| Supabase PostgreSQL | Persistent database |
| Supabase RLS | Database access control |
| PostgreSQL Functions | Public verification and database operations |
| Vitest | Unit testing |
| CSS | Responsive interface and styling |
| Lucide React | Interface icons |
| Framer Motion | UI animations |

## Requirements

- Node.js 18.18+ (Node.js 20 LTS recommended)
- npm 9+
- A Supabase project for persistent authentication and database functionality

## Installation and Local Development

Clone the repository:

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd volunteerproof
```

Install dependencies:

```bash
npm install
```

Create your environment file:

```bash
cp .env.example .env
```

Configure the Supabase environment variables:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_KEY
```

Start the development server:

```bash
npm run dev
```

Open the local URL displayed by Vite.

If Supabase is not configured, the application runs in demo mode.

---

## Supabase Setup

### 1. Create a Supabase project

Create a project from the [Supabase Dashboard](https://supabase.com/dashboard).

### 2. Configure environment variables

Open **Project Settings → API** and obtain:

- Project URL
- Anon / publishable key

Add these values to your `.env` file:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_KEY
```

### 3. Create the database schema

Open **SQL Editor** in your Supabase project and execute:

```text
supabase/schema.sql
```

The schema establishes the application's database tables, relationships, triggers, RLS policies, and public verification functionality.

### 4. Enable authentication

In Supabase, open:

**Authentication → Providers → Email**

Enable email authentication and configure email confirmation and password requirements according to your deployment needs.

### 5. Create user accounts

Register through the application's authentication page.

New accounts receive a volunteer profile by default.

### 6. Assign reviewer and administrator roles

Role assignments must be performed by a trusted administrator through the Supabase SQL Editor or another secured administrative process.

To promote an account to reviewer:

```sql
UPDATE public.profiles
SET role = 'reviewer',
    updated_at = NOW()
WHERE id = 'AUTH_USER_UUID';
```

To promote an account to administrator:

```sql
UPDATE public.profiles
SET role = 'admin',
    updated_at = NOW()
WHERE id = 'AUTH_USER_UUID';
```

Replace `AUTH_USER_UUID` with the corresponding user's ID from Supabase Authentication.

To inspect registered profiles:

```sql
SELECT
    id,
    full_name,
    role,
    created_at,
    updated_at
FROM public.profiles
ORDER BY created_at DESC;
```

**Important:** Never expose role assignment through an unrestricted public endpoint. Do not allow users to promote themselves to reviewer or administrator.

### 7. Configure production authentication URLs

Before deployment, configure the Supabase Auth site URL and redirect URLs to include:

- Your deployed application domain.
- Your local development URL.

---

## Application Routes

| Route | Access | Description |
|---|---|---|
| `/` | All authenticated roles | Role-specific dashboard |
| `/contributions` | Volunteer | Manage contributions |
| `/reviews` | Reviewer, Admin | Review submitted contributions |
| `/audit` | Reviewer, Admin | View audit history |
| `/reviewer-management` | Admin | Manage reviewer access |
| `/settings` | All authenticated roles | Account settings |
| `/verify/:token` | Public | Verify an approved contribution |

Unauthorized users are redirected away from restricted application pages.

Public verification is handled separately from authenticated application routes.

## Database Overview

The database includes the following main entities:

| Table | Purpose |
|---|---|
| `profiles` | User profiles and application roles |
| `contributions` | Volunteer contribution records |
| `verification_links` | Public verification tokens and revocation/expiration information |
| `audit_events` | Contribution activity and audit history |

The database also uses PostgreSQL functions and triggers to support verification and record tracking.

### Contribution statuses

| Status | Meaning |
|---|---|
| `pending` | Waiting for reviewer action |
| `approved` | Reviewed and approved |
| `needs_changes` | Requires volunteer updates |
| `revoked` | Previously approved contribution has been revoked |

---

## Backend Architecture

VolunteerProof uses Supabase as its primary backend infrastructure.

- **Frontend:** React + Vite, deployed on Vercel.
- **Database:** Supabase PostgreSQL.
- **Authentication:** Supabase Auth.
- **Server-side functions:** Supabase Edge Functions.
- **Access control:** Supabase Row Level Security (RLS).

### Express Backend

The `backend/server.js` file contains a standalone Express server intended for optional backend services or future server-side integrations.

It is not automatically started or used by the standard Vite development or Vercel production deployment.

The application currently relies on Supabase services for its primary backend functionality. The Express server must be deployed separately and explicitly configured before it can serve production requests.

### Deployment

To deploy the frontend:

```bash
npm install
npm run build
```

Deploy the generated `dist` directory to Vercel.

Supabase Edge Functions must be deployed separately using the Supabase CLI.


## Security and Privacy

VolunteerProof is designed to limit access to contribution information.

- Never commit `.env` files or expose secret credentials.
- The frontend uses only the Supabase anon/publishable key.
- Never place a Supabase `service_role` key, database password, or JWT secret in a `VITE_*` variable.
- Enable RLS on all tables containing application data.
- Enforce volunteer ownership and reviewer/admin permissions through database policies.
- Do not rely on client-side role checks as the only security mechanism.
- Public verification returns an explicit allow-list of fields.
- Public responses must not include evidence references, email addresses, profile IDs, reviewer notes, or internal audit information.
- Public verification requires an approved contribution, valid share token, and consent.
- Revoked or expired verification links must not return a public record.
- Store uploaded evidence in private Supabase Storage buckets if file-upload functionality is enabled.
- Collect only information necessary for contribution verification.

### Administrative security

Administrator and reviewer roles should only be assigned through trusted administrative operations.

The application's role-based navigation controls the user interface, while Supabase RLS policies and database permissions enforce access to protected records.

### Public verification security

The public verification page calls:

```sql
public.get_public_verification(share_token)
```

This function is responsible for checking the token and associated contribution before returning the permitted public fields.

Do not replace this approach with unrestricted anonymous access to the `contributions` or `verification_links` tables.

---

## Project Structure

```text
volunteerproof/
├── src/
│   ├── components/
│   │   ├── Sidebar.jsx
│   │   ├── Topbar.jsx
│   │   ├── StatusBadge.jsx
│   │   ├── StatCard.jsx
│   │   └── ...
│   ├── lib/
│   │   ├── supabase.js
│   │   ├── demoData.js
│   │   └── verification.js
│   ├── pages/
│   │   ├── Dashboard.jsx
│   │   ├── AdminDashboard.jsx
│   │   ├── Contributions.jsx
│   │   ├── Reviews.jsx
│   │   ├── Audit.jsx
│   │   ├── ReviewerManagement.jsx
│   │   ├── Settings.jsx
│   │   ├── PublicVerification.jsx
│   │   └── ...
│   ├── test/
│   │   └── ...
│   ├── App.jsx
│   ├── main.jsx
│   └── styles.css
├── supabase/
│   └── schema.sql
├── .env.example
├── index.html
├── package.json
└── vite.config.js
```

*The structure above describes the main application areas; individual filenames may vary depending on the current repository version.*

## Available Scripts

```bash
npm run dev
```

Starts the Vite development server.

```bash
npm run build
```

Creates the production build in `dist/`.

```bash
npm run preview
```

Previews the production build locally.

```bash
npm test
```

Runs the Vitest test suite.

```bash
npm run test:watch
```

Runs tests in watch mode.

```bash
npm run test:coverage
```

Runs test coverage if the required coverage provider is configured.

## Testing

The unit tests cover:

- Whole and fractional hour formatting.
- Consent and approval requirements for sharing.
- Public verification field allow-listing.
- Exclusion of private fields from public verification responses.

Run the test suite:

```bash
npm test
```

## Build and Deployment

Build the application:

```bash
npm run build
```

Deploy the generated `dist/` directory to a static hosting provider such as:

- [Vercel](https://vercel.com/)
- [Netlify](https://www.netlify.com/)
- [Cloudflare Pages](https://pages.cloudflare.com/)

Configure the following environment variables in your hosting provider:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_KEY
```

Also configure the production domain in Supabase Authentication redirect settings.

Before public production launch, review RLS policies, database function permissions, audit-log protections, evidence storage privacy, token abuse controls, and link-revocation behavior.

## Current Project Scope

VolunteerProof provides the core volunteer contribution, review, administrative, audit, and public verification workflows.

For a larger production deployment, consider additional improvements such as:

- Private evidence file uploads and reviewer-only access.
- Dedicated verification-link revocation controls.
- Immutable audit-log protections.
- Rate limiting and monitoring for public verification requests.
- Automated integration and end-to-end tests.
- Organization-level management and reporting.
- Defined data retention and deletion policies.

These are potential production-hardening improvements and should not be interpreted as features already implemented unless they are present in the deployed application.

## License

No license has been specified yet. Choose and add an appropriate license before distributing or allowing reuse of this project.