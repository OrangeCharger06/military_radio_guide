# Military Radio Guide

A free guide to publicly available information about military radios, with troubleshooting steps. Built as a capstone project.

**Live site:** https://orangecharger06.github.io/military_radio_guide/ (available after the first successful deployment)

## Purpose

The site puts radio overviews and common problems, causes and fixes in one searchable place. Users create an account, log in, and search the guides.

## How it works

| Part | Job |
|---|---|
| **GitHub** | Stores the website code, database migration and workflow |
| **GitHub Actions** | On every push to `main`, updates the database, then publishes the site |
| **GitHub Pages** | Hosts the `site` folder |
| **Supabase** | Handles accounts and stores the radio guides and login records |

1. A push to `main` starts [the workflow](.github/workflows/deploy.yml).
2. It runs `supabase link` and `supabase db push` to apply new files in [`supabase/migrations`](supabase/migrations).
3. Only if that succeeds, it deploys the `site` folder to GitHub Pages.
4. In the browser, the site talks directly to Supabase to log users in and load the guides.

The site is plain HTML, CSS and JavaScript with no build step. The project URL and publishable key in `site/config.js` are designed to be public. Row level security (RLS) and table permissions protect the data: only logged-in users can read `radio_guides`, and website visitors have no access to `login_events`.

## How login tracking works

When someone logs in, Supabase Auth updates `last_sign_in_at` on their account. A database trigger, `on_user_login`, sees that change and saves the user ID, email and time in `login_events`. The website cannot read or change this table; the project owner views it in the Supabase dashboard.

The sign-up form tells users that logins are recorded. Reopening the site while still logged in is not a new login, so it is not recorded.

## How Claude Code was used

I gave Claude Code (Anthropic's AI coding assistant) the requirements, including the login-tracking SQL. It proposed a plan, which I approved, then wrote the website, the rest of the migration, the workflow and this README. Nothing is committed or pushed without my approval.

## Setup

1. Create a Supabase project. Under **Authentication**, in the email provider settings, turn off **Confirm email**.
2. Put the project URL and **publishable** key in `site/config.js`. Never use a secret key there.
3. In GitHub, open **Settings → Secrets and variables → Actions** and add the three secrets below.
4. Open **Settings → Pages** and set the source to **GitHub Actions**.
5. Push to `main` and watch the run in the **Actions** tab.
6. Add guides in the Supabase **Table Editor**, in `radio_guides`. Radio content is never stored in this repository.

### Secret names

Values belong only in GitHub's secret settings, never in this repository.

- `SUPABASE_ACCESS_TOKEN`
- `SUPABASE_DB_PASSWORD`
- `SUPABASE_PROJECT_ID`

## Screenshots

_To be added after the first deployment: login and sign-up forms, guide search, and a successful workflow run. Use a made-up sample guide and account so no radio content or real email addresses appear here._

## Limitations

- Anyone can sign up, so anyone with an account can read the guides.
- Email addresses are not verified, and there is no password reset page.
- Login records keep the email address even after an account is deleted.
- If the login-tracking trigger fails, logins can fail too.
- Guides can only be added or edited in the Supabase dashboard.
- The guide is for learning and does not replace official manuals or training.

## Content sources

Guides should use only publicly released information. Each entry has a `source` field, shown with the guide, that says where its information came from.
