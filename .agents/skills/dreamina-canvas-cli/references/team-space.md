# Team discovery and space selection

## Availability and boundaries

Read this when the installed `schema` exposes `team ls` and `space use/current`. Choose the user's intended space explicitly; discovery does not select a space, grant permissions, or approve credits. Do not bypass refusals with raw requests or switch to personal billing.

## Discover and select

Completed `auth login` / `auth wait`, reused sign-in, and `auth account` can return `teamSpaceDiscovery`. Use that result directly; do not call `team ls` again just to show the same choices. For an existing login without such a result in this interaction, use `auth account`.

- `status=known, hasTeamSpace=true`: show personal space and the returned team names/IDs. Follow a space already specified by the user; otherwise ask which space to use. Do not choose the first item or silently reuse a remembered team.
- `status=known, hasTeamSpace=false`: continue the personal workflow without rewriting an existing selection or bypassing an earlier access refusal.
- `status=unknown`: sign-in may have succeeded while discovery failed. Follow the nested error and retry `auth account` when appropriate; do not interpret unknown as no teams or restart sign-in for a non-authentication failure.
- If the field is absent, check the installed schema and follow any upgrade requirement. Do not invent an empty directory.

After the user chooses a team, use its returned ID:

```bash
dreamina-canvas space use team "$TEAM_ID"
dreamina-canvas canvas ls
dreamina-canvas canvas use "$PROJECT_ID"
```

Use `space use personal` for an explicitly chosen personal space. For an explicit directory or detail request, use `team ls`; follow its `hasMore/nextCursor` with `--cursor` unchanged. Show names with IDs, preserve large team IDs as decimal strings, and keep empty-name teams selectable by ID. Listing changes no selection.

## Work on the intended canvas

- `space use` verifies the chosen space and preserves each space's remembered canvas. `canvas use` verifies the canvas within that space; select the intended space explicitly before choosing a canvas from another space.
- `canvas create` uses the selected space; only `--use` selects the created canvas. Saving a node without `--run` does not generate media.
- An explicit `--project-id` targets that canvas without changing the local selection. Reads, writes and generation require the current space to match the canvas space, including personal-to-team access. On mismatch, stop and ask the user to choose the intended space; use `space use team <team-id>` or `space use personal` explicitly before retrying. Do not alter headers or silently switch spaces.
- Canvas access and editing permissions are checked for the target. `resource upload` checks editing access before transferring files; an access failure is not a reason to upload elsewhere. Shared node/resource commands come from the current schema.

## Consumption and original-identity recovery

Follow [credit approval](credits-and-hitl.md). Before approval, check the returned `consumptionSubject` against the intended account and canvas; show the team name/ID when present. `userId` identifies the initiating account, not the team owner. Missing or conflicting attribution requires clarification before spending.

Personal-space access is decided by the service's admission result; non-members may also be admitted, so do not block users in advance based on membership. Team-space membership, access, and payment eligibility follow the current service result; personal VIP or another team's eligibility cannot replace permissions for the target team. Team identity does not grant personal model entitlements or change the personal credit payer.

Follow [operation recovery](recovery-and-idempotency.md) for the original account, context and IDs, and [node deletion](node-deletion.md) for deletion batches. Changing the local selection does not change an accepted operation's debit, settlement or refund subject. Never switch spaces or wallets as a recovery shortcut.

Before installing an older CLI that only supports personal space, run `space use personal`. If you already downgraded and the selection cannot be read, reopen the team-capable version and select personal space.

## Refusals and next steps

- For membership, subscription, seat or consumption refusals, follow the structured error and have an authorized team member resolve the stated condition. Do not repeat sign-in unless authentication failed.
- If team facts are temporarily unavailable, retry the same read when permitted. Do not report an empty list or switch spaces to bypass the error.
- If another local process changes the context during selection, inspect `space current`, then explicitly choose the intended target. Do not overwrite the other process's choice.
- For local-record failures, follow [authentication and execution permissions](authentication.md); preserve existing state rather than clearing it to make a retry pass.

## Team list details

`team ls` can return creator names, subscription snapshots and the current member's available credits. Request these details when needed; login discovery already supplies the basic choices.

Missing detail fields mean unavailable information, not no subscription or zero credits. Preserve known `isVip=false` and `available="0"`. `role=owner` means the current owner; `isCreator` is a separate fact. Credit `scope=team_member` describes this member's allocation, not the team's total pool. These snapshots do not authorize spending or guarantee the next request will succeed.

## Check current context

Use `space current` and `canvas current` for fresh server facts; rerun the same command to check again, without `--refresh`. `checkedAt` is the check time, not a permission or subscription expiry. Failed verification leaves the selection unchanged. Each account keeps its own selection; use the main Skill's canvas-selection steps when no current canvas is available.

`auth account` queries the personal account's membership and credits; `space current` queries the selected space's details, and `team ls` queries team details. `canvas current/use` return only canvas information, permissions, and the check time; use `auth account` or `space current` for account and space details. Membership dates describe the current tier's effective period, independently of credit expiry. Query the installed version's `schema` for specific fields.
