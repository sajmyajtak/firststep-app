---
name: firststep
description: Operate the FirstStep referral-bonus app (referral programs of banks and other services, community referral codes, user claims, wallet payouts) through the FirstStep MCP tools or CLI — review claims, send payouts, manage programs, codes and partners, and answer questions about users and money with exact numbers.
metadata:
  version: "1"
---

# FirstStep: running the referral-bonus app

FirstStep is a catalogue of "refer a friend" programs: people open an account at a bank — or sign up for
any other service with a referral program (brokers, crypto, rides, food delivery, travel, telco,
energy…) — through a referral link or code and get the sign-up bonus. Every offer is one program:

- `service_bonus_czk`: what the bank/service itself pays the newcomer (it pays them directly).
- `reward_czk`: our extra bonus, credited to the FirstStep wallet after the partner confirms (0 = none).
- `referral_code`: the official code to enter at sign-up; `url`: the link with the referral.
- `community_codes`: users may share their own codes; newcomers get them in fair rotation
  (least-used first), and a code reported as broken 3× is hidden.

## Connect only when you need it

- If the `firststep` tools are already in your tool list, use them directly.
- Otherwise use the CLI from the project folder: `node bin/firststep.mjs <tool-with-dashes> --param value`
  (`npm run cli -- …` works too). `firststep commands` lists every tool, `firststep <tool> --help` its
  parameters. Every MCP tool is also a CLI command with the same name (underscores ↔ dashes).
- `firststep doctor` checks the database, migrations, an admin account and the postback secret.
  `firststep setup --client claude-code --dry-run` shows how to connect a client; only add `--yes`
  after the user agrees.

## Money rules (read before changing anything)

- All amounts in tool results are in Czech crowns (`*_czk`). Internally they are stored in haléře.
- The wallet is an append-only ledger: balance = sum of transactions. Never "fix" a balance by
  editing data; use `balance_adjust` with a clear reason the user will see.
- `claim_approve` credits the reward exactly once (a repeat call returns `already: true`) and pays the
  referral bonus to both friends on the invited user's first approved claim.
- `payout_mark_paid` only records that the bank transfer was sent — do it only after the money really
  left. `payout_reject` refunds the amount to the wallet.
- Approving claims, paying out, adjusting balances and deleting offers or partners change real money
  or data: confirm with the person first unless they explicitly asked for that exact action.

## Daily operator routine

1. `stats_show`: how many claims wait for review and how many payouts wait to be sent.
2. `claims_list --status submitted`: oldest first. Look at `proof_url` and `note`, compare with the
   offer's steps (`offer_show`). Approve with `claim_approve`, or `claim_reject` with a reason the
   user can act on (what is missing, what to resend).
3. `payouts_list --status requested`: send each transfer from the bank, then `payout_mark_paid`.
   Reject invalid accounts with `payout_reject` and a reason.

## Community codes and suggestions

- `codes_list` (filter `--status hidden` for reported ones), `code_set_status` to hide or restore a code,
  `code_add` to save a user's code, `code_assign` to see/give the code a newcomer gets.
- `suggestions_list --status new`: services users want added. After creating the program with
  `offer_create`, mark the suggestion with `suggestion_set_status --status added`.
- Only allow community codes (`allow_community_codes`) where the service's terms permit sharing codes.

## Offers (programs)

- `offers_list` / `offer_show` to read; `offer_create`, `offer_update`, `offer_set_active` to change.
- The partner URL must contain `{click_id}` where the partner or affiliate network expects a sub-id;
  their postback calls `/api/postback?click_id=…&status=approved&secret=…` and the reward is credited
  automatically.
- Prefer `offer_set_active false` over deleting; offers with paid rewards can't be deleted.
- Never invent partner terms, referral codes or bonus amounts: take them from the service's official
  referral program terms or the partner's agreement.

## Answering questions

Use exact numbers from the tools (`user_show`, `wallet_show`, `claims_list`), say which tool they came
from, and don't guess. Don't paste e-mails or bank account numbers into places others can read unless
the person asked for them.
