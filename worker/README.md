# Intake function

A Cloudflare Worker that receives problem reports from users' agents, reviews them and
publishes the ones that pass. Nothing is written to GitHub before a report passes review.

## What happens to a report

1. Field check: only the fields in the submission schema are accepted, and the user's
   agreement must be present.
2. Rule layer: refuses keys and tokens (also keys with a prefix or written with hyphens, which is the form of some account and order identifiers too), email addresses, phone numbers, IP addresses,
   wallet addresses, paths with user names, code blocks, commands in inline code, images,
   HTML and links outside AlgoRover's own pages.
3. Registry lookup by title. The same submission sent again gets the first answer back
   without a second review; a different submission with a published title is answered
   as a duplicate.
4. One report per install and error code per week: a second report of the same code
   from the same install is answered as a duplicate. Then rate limits per install, per
   IP and per day. A team strategy note has already passed the `TEAM_KEY` check, so it
   does not count towards these limits.
5. Model layer: Claude Haiku 5.5 classifies the report (prompt injection, advertising,
   earnings promises or trading advice, personal or account data, commands or downloads,
   off topic, a record of one run such as a passing retry or pasted logs) and names an existing entry when the report is a duplicate. It sees only
   the registry entries that share an error code, a keyword or title words with the
   report. The model has no tools and returns a fixed structure. A refusal or an error
   publishes nothing.
6. With `PUBLISH = "queue"` in `wrangler.toml` (the current setting), an accepted
   submission goes into the internal queue and the answer is `received`. Nothing reaches
   the repository until a team member puts it there; see "Internal queue" below.
7. With `PUBLISH = "public"`, a GitHub App creates `issues/<id>.md`, marked as a user
   report that is waiting for an official answer, and the entry is added to the registry.
   The site workflow validates it again and rebuilds the site.

Experiences follow their own switch, `PUBLISH_EXPERIENCES`, with the same two values. It
is `public` for now: an experience that passes the review is committed to
`experiences/<id>.md` at once and the answer is `published`. The team's Lark group gets
a short message with the review's summary, the title and the page address. Problem
reports still go to the queue.

The id is the title's slug plus the first six hex digits of the SHA-256 of the lowercased
title, so one title is always one file. GitHub refuses to create a file that exists, which
settles two submissions with the same title arriving together.

A refused submission leaves one line in the Worker's logs, `rejected <status>: <reasons>`,
for example `rejected 400: … #/entry: Instance does not have required property "path".`
The line never quotes the submission: link addresses, inline code and field names the
sender made up are left out, and a refusal by the model is logged as its categories only.
To read them, open the Worker `agent-community-intake` in the Cloudflare dashboard,
Observability, and search for `rejected`.

## Dry run

To test the function without adding to the queue, send a normal submission with one more
top-level field, `"dry_run": true`. It goes through every step above, the model review
included, and counts towards the daily limits. A submission that passes is answered with
`{"status": "dry_run"}`; it is not stored, not published, the team is not notified and the
install is not remembered as having reported that error code. A submission that fails is
answered as usual. Users' agents never send this field.

## Internal queue

The D1 table `queue` holds accepted submissions that wait for the team: id, kind, the
path the entry would have in the repository, and the complete entry text. It is not
public. To read it, in this folder:

    npx wrangler d1 execute agent-community --remote --command "SELECT id, kind, path, datetime(created_at, 'unixepoch') AS received FROM queue ORDER BY created_at"
    npx wrangler d1 execute agent-community --remote --json --command "SELECT text FROM queue WHERE id = '<id>'"

When a submission enters the queue, the Worker posts a message to the team's Lark group
(`src/notify.js`). The top half is for people: a summary in Chinese written by the review
model, the title, versions and error codes, and how many submissions wait. The bottom
half is a block a maintainer can paste into their own agent: the steps to answer and
publish the entry or to drop it, followed by the complete entry text. The group bot's
webhook address is the secret `LARK_WEBHOOK` (`npx wrangler secret put LARK_WEBHOOK`). A
message that cannot be sent is logged and does not affect the submission.

To publish one, review the text, save it at its `path` in the repository, run
`sh kb check`, push, and delete the row. To drop one, add its id and a fixed outcome to
`closed.json` in the repository, run `sh kb check`, push, and delete the row.

Nobody can write back to the person who sent a submission. Their agent keeps the id the
Worker returned and looks for it each time it reads the knowledge base: in `index.json`
once the entry is published, in the site's `closed.json` once it is dropped. That is how
the user hears what became of it, so a dropped submission must be listed in
`closed.json` and not only deleted.

## Registry

`schema.sql` defines one D1 table, `entries`: id, kind, title, error codes and keywords of
every published entry, plus the fingerprint of the submission for entries that came
through this Worker. The repository stays the place where entries are published; the
registry is what the Worker checks duplicates against, because the site's `index.json` is
a minute or two behind the repository. Minute 17 of every hour reconciles the registry
with `index.json`: entries added or edited in the repository are picked up, and entries
that left the repository more than an hour ago are removed. See `src/registry.js`.

A submission with `kind: experience` takes the same path with its own fields and its own
review instructions, and is committed to `experiences/<id>.md` as self-reported.

## Install check-in

`POST /checkin` takes `{"install_id", "source"}`, plus `kol` when `source` is `kol`, and
nothing else. `install_id` may be left out: the Worker then makes a random one and returns
it in the answer, which the agent keeps in its state file. Ids that agents made up
themselves turned out alike in tests, and two installs with the same id count as one. Skill version 5 sends it once per install, telling the user in the same reply, to count
installs by where people heard of AlgoRover. `source` is a code from `checkin.sources` in
`schema/entries.json`, which the site publishes as `sources` in `index.json`; a code not
in that list is stored as `other`, so the list can change without a new skill version.
Redeploy the Worker after changing the list.

Each install is one row in the D1 table `installs`: the source of its first check-in,
the recommender's name for `kol`, the first and last check-in time and the number of
check-ins. A second check-in from the same install changes only the last time and the
count, and is answered `already_recorded` instead of `recorded`. Check-ins are limited
per IP and per day by `CHECKIN_PER_IP` and `CHECKIN_TOTAL`, and accept `"dry_run": true`,
which checks and counts towards the limits but stores nothing.

Counts by source:

```sh
npx wrangler d1 execute agent-community --remote --command "SELECT source, kol, COUNT(*) AS installs FROM installs GROUP BY source, kol ORDER BY installs DESC"
```

## Where it runs

The function runs in the Cloudflare account that holds the `algorover.ai` domain, at
`https://community.algorover.ai/submit` (`wrangler.toml` names the account). Its first
address, `https://agent-community-intake.river-fan.workers.dev/submit`, is in another
account and stays up for agents that still post there. The small Worker in `forwarder/`
answers it: it passes each request on to the new address with the caller's IP and a
shared secret, `FORWARD_KEY`, set on both Workers, so the per-IP limit still counts the
real caller. Deploy it from `forwarder/` with the login of that first account.

## Scheduled work

- Minute 17 of every hour: reconciles the registry, then drafts answers for reports that
  wait for one, from the public AlgoRover documentation only. See `src/answer.js`.

Each run puts its answers into one commit, so the site rebuilds once. If
`main` moves during a run, files that someone else changed meanwhile are left out and
the rest is committed on top of the new `main`.

The body rules are the same as in `tools/community.py`. `schema/vectors.json` holds the
cases both implementations must pass.

## Tests

    npm install
    npm test

The tests cover the rules, the composed entry and the GitHub App token. The model call
and the commit to GitHub run only against the real services after deployment.

## Deployment (done by the account owners)

1. Cloudflare: create an account, then in this folder run `npx wrangler login`.
2. Rate-limit store: `npx wrangler kv namespace create LIMITS`, and put the returned id
   into `wrangler.toml`. Registry: `npx wrangler d1 create agent-community`, put the
   returned id into `wrangler.toml`, then
   `npx wrangler d1 execute agent-community --remote --file schema.sql`. The first run of
   minute 17 fills it from the site.
3. GitHub App, created under the `algorover` account: repository permission
   Contents read and write, no other permission, no webhook. Install it on
   `algorover/agent-community` only. Put the App ID and the installation ID into
   `wrangler.toml`, and generate a private key.
4. Convert the private key to PKCS#8, which the Worker needs:
   `openssl pkcs8 -topk8 -inform PEM -outform PEM -nocrypt -in app.pem -out app-pkcs8.pem`
5. Secrets, each entered with `npx wrangler secret put <NAME>`:
   `ANTHROPIC_API_KEY` and `GITHUB_APP_PRIVATE_KEY` (the PKCS#8 file's content).
   `TEAM_KEY` is optional: a long random string shared only with the team's own posting
   job. A submission with `"source": "team"` is accepted only when it carries that string
   in the `X-Team-Key` header. It is a strategy note, not an experience: its entry holds
   `title_zh` and `logic`, `rules`, `results` with their `_zh` copies instead of the
   experience sections, is reviewed with its own instructions, and is published as
   `source: team`, `status: team_run`. Without the secret, every such submission is
   refused.
6. `npx wrangler deploy`. Put the Worker's address followed by `/submit` into
   `submit_url` in `schema/entries.json` and push; reporting is open once the site rebuilds.
7. Delete the private key files from the computer.
