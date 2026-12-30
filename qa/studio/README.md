# Studio owner approval checks

This branch is for isolated security testing only. Never apply candidate.sql to production or merge this branch as a deployment. No remote database, real users, stored credentials or deployment token are needed.

Pushes to qa/studio-owner-only-20261230 run the repository schema with the candidate migration twice on two disposable databases. PostgreSQL 17 via PGlite uses fixture Auth and Storage tables. The Supabase CLI job uses the local Docker stack. The tests simulate session identities through database roles and claims. They do not authenticate browsers, send mail or test hosted Auth or Storage HTTP endpoints.

Run from qa/studio with Node 22 or newer:

    npm ci --ignore-scripts --no-audit --no-fund
    node run.mjs --embedded

On an isolated Linux runner with Docker, bash start.sh additionally runs the ephemeral Supabase suite. Local credentials and startup logs must never be uploaded.

The sole publisher is a synthetic, verified, active super administrator identified by a separate singleton record. Unconfigured, secondary, suspended or demoted accounts cannot approve. Publishing a client draft requires the current submitted revision and matching public content. The owner release call constitutes approval. No live account is provisioned. Production needs independent identity verification, UI parity, hosted integration checks and separate approval. The candidate now projects Visual and demo documents on the database server. It checks all 20 catalog templates, redacts structured contact and payment fields in demos, and tests the reviewed demo in Chrome on a disposable project. Text, uploaded images, stylesheets and remote resources still require owner inspection. The owner must be configured separately via a trusted migration. No automatic promotion occurs.

The Supabase job also creates disposable local password sessions and tests real REST and Storage requests over loopback. It cannot validate hosted providers or the production owner identity.
