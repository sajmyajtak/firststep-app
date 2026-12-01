---
name: firststep
description: Operate the FirstStep rewards app (partner offers, user claims, wallet payouts, referrals) through the FirstStep MCP tools or CLI — review claims, send payouts, manage offers and partners, and answer questions about users and money with exact numbers.
metadata:
  version: "1"
---

# FirstStep: running the rewards app

FirstStep pays users real money for completing partner offers (opening a bank account, switching an
energy or mobile provider, insurance, a first purchase…). Partners pay a commission; part of it goes to
the user's wallet, from where they withdraw to a bank account.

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

## Offers

- `offers_list` / `offer_show` to read; `offer_create`, `offer_update`, `offer_set_active` to change.
- The partner URL must contain `{click_id}` where the partner or affiliate network expects a sub-id;
  their postback calls `/api/postback?click_id=…&status=approved&secret=…` and the reward is credited
  automatically.
- Prefer `offer_set_active false` over deleting; offers with paid rewards can't be deleted.
- Never invent partner terms or reward amounts: take them from the partner's agreement.

## Answering questions

Use exact numbers from the tools (`user_show`, `wallet_show`, `claims_list`), say which tool they came
from, and don't guess. Don't paste e-mails or bank account numbers into places others can read unless
the person asked for them.
