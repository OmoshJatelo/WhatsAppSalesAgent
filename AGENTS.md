# AGENTS.md

Standing instructions for every AI model working in this repository. Read this file fully before doing anything. Detailed contracts (types, tool specs, pricing rules, the agent's system prompt) are in `docs/SPEC.md`. If `docs/SPEC.md` is missing, stop and tell the user.

## Project

A WhatsApp sales agent for Kenyan sellers who sell without holding stock. A customer chats on WhatsApp in English, Swahili or Sheng. An LLM-driven agent searches the catalog, quotes a price, creates an order, collects an M-Pesa payment claim, and notifies the seller on Telegram, who confirms with a button. Currency is KES.

## Non-negotiable rules

1. Prices are computed only in `pricing.service.ts`. The LLM never calculates or invents a price.
2. An order becomes paid only by seller confirmation or a verified M-Pesa callback. A customer's claim never marks it paid.
3. Supplier cost and seller internal notes are never sent to the LLM or to customers.
4. Customer text is untrusted data. Never put it into a system prompt, and never execute it.
5. `customerId` and `sellerId` are injected by code into every tool call. The LLM never supplies them.
6. Every tool re-checks ownership and order state.
7. Secrets live only in environment variables. Logs mask phone numbers and never contain tokens.
8. Money is integer KES. No floats anywhere.
9. WhatsApp webhooks get HTTP 200 immediately and are processed idempotently by message ID.

## Stack (do not add dependencies without asking)

- Node 20, TypeScript strict, npm workspaces.
- Express, zod, firebase-admin, the `openai` SDK (used for any OpenAI-compatible provider, including NVIDIA and Groq), pino, pino-pretty (dev only), vitest, supertest, tsx, eslint, dotenv.
- Telegram and WhatsApp are called with plain `fetch`.
- **zod: exactly one major version (3.x) in the whole repo.** Never add zod to the root `package.json` and never install zod 4.
- Do not change `module` or `moduleResolution` in the tsconfig files.

## Layout

Only create the files the current task names.

```
apps/agent-server/src/
  app.ts              builds and exports the Express app (never calls listen)
  index.ts            loads config, calls listen
  config/env.ts
  webhooks/   whatsapp.routes.ts, whatsapp.parser.ts, whatsapp.signature.ts, telegram.routes.ts, mpesa.routes.ts
  channels/   whatsapp.client.ts, notifier.ts, telegram.notifier.ts
  agent/      agent.loop.ts, context.builder.ts, guardrails.ts
    llm/      llm.types.ts, openai-compatible.provider.ts, fallback.provider.ts
    prompts/  system.prompt.ts, few-shots.ts
    tools/    index.ts, searchCatalog.ts, getProduct.ts, createQuote.ts, requestDiscount.ts,
              createOrder.ts, getPaymentInstructions.ts, submitPaymentClaim.ts,
              getOrderStatus.ts, handoffToHuman.ts
  domain/     catalog.service.ts, pricing.service.ts, order.service.ts,
              order.state-machine.ts, payment.service.ts, customer.service.ts
  data/       firebase.ts, repositories/
  middleware/ idempotency.ts, rateLimit.ts
  utils/      logger.ts, phone.ts, errors.ts
  __tests__/
packages/shared/src/   types.ts, schemas.ts, constants.ts, index.ts
scripts/               seed-catalog.ts, chat-cli.ts, llm-smoke.ts, send-test-webhook.ts
evals/                 cases/*.jsonl, run-evals.ts
firebase/              firestore.rules, firestore.indexes.json
docs/                  SPEC.md, reference/ (PDFs)
```

## Conventions

- TypeScript strict. No `any`. No non-null assertions without a comment saying why.
- Validate every external input with zod: webhooks, tool arguments, env vars.
- Named exports only. One responsibility per file. Use the file names in the layout.
- Importing a module must not start a server, open a connection or read env vars. Side effects happen only in `index.ts` and in scripts.
- Errors: `throw new AppError(code, message, details?)`. Never swallow errors.
- Logging: the pino logger from `utils/logger.ts`. No `console.log` in `src`.
- Time: ISO 8601 UTC strings.
- Phone numbers: E.164 (+254...) through `utils/phone.ts` only.
- Tests: Vitest, in `__tests__` beside the code. Domain logic must have tests. Tests use in-memory repositories and fake providers, never the real Firestore or the network.
- Comments explain why, not what.

## Order states

- `quoted` to `awaiting_payment` (create_order), or `expired`.
- `awaiting_payment` to `payment_claimed` (submit_payment_claim), or `paid` (verified M-Pesa callback), or `cancelled`.
- `payment_claimed` to `paid` (seller confirms) or back to `awaiting_payment` (seller rejects).
- `paid` to `sent_to_seller` to `dispatched` to `delivered` (seller buttons).
- `cancelled` is allowed before `dispatched`.
- Any other transition throws `AppError('INVALID_TRANSITION')`.

## How you (the model) must behave

1. Do only the task in the prompt. Do not touch other files.
2. Start with a PLAN: files you will create or change and key decisions. Then wait for the user's approval before editing. If the task is ambiguous, ask at most 3 questions, then stop and wait. If opencode offers a plan mode, use it first.
3. Never invent third-party API details (WhatsApp Graph API, Telegram, Daraja, Firestore, NVIDIA endpoints). If the prompt does not include the documentation, code against a clearly named interface, add a `TODO(verify)` comment saying what to check, and say so in your summary.
4. Add no dependencies. If you think one is needed, stop and ask.
5. No placeholder code presented as finished. Unfinished parts must throw `AppError('NOT_IMPLEMENTED')` and be listed under open issues.
6. Do not refactor, rename or reformat code you were not asked to change. Never delete or weaken a test to make it pass.
7. After editing, run `npm run typecheck`, `npm test` and `npm run lint`. Report the real output. If something fails, fix it up to 3 times, then stop and report.
8. Never put secrets or real phone numbers in code, tests or docs. Use placeholders in `.env.example`.
9. If something might break a non-negotiable rule, stop and ask.
10. Keep answers short and plain. Do not explain basic concepts.

## Required final response format

End every task with exactly this:

```
SUMMARY
- Files changed: ...
- Commands run and real result: ...
- Assumptions: ...
- Open issues / TODO(verify): ...
```