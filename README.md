# Haven — VWO RCA Demo Storefront

A polished React/Vite demo storefront for a VWO **Testing** project and n8n RCA workflow. It includes catalog filtering, a cart, a simulated checkout, VWO goal events, n8n webhook events, commit/deployment metadata, and a reversible checkout regression.

## Run locally

```sh
npm install
npm run dev
```

Open the Vite URL printed in the terminal.

## Configure VWO

Copy `.env.example` to `.env.local` and set:

- `VITE_VWO_ACCOUNT_ID`: VWO account ID used to load SmartCode.
- `VITE_CHECKOUT_VARIATION`: `control` or `regression`.
- `VITE_N8N_WEBHOOK_URL`: optional n8n webhook URL.
- `VITE_COMMIT_SHA`: optional commit SHA attached to every RCA event.

Restart Vite after changing environment variables.

## VWO Testing setup

1. Create a VWO **Testing** project for the demo domain.
2. Add SmartCode with `VITE_VWO_ACCOUNT_ID`.
3. Create goals for:
   - `demo.checkout_started`
   - `demo.order_completed`
   - `demo.checkout_validation_error`
4. Create an A/B campaign:
   - Control: `VITE_CHECKOUT_VARIATION=control`
   - Regression: `VITE_CHECKOUT_VARIATION=regression`
5. Use the built-in synthetic traffic button only for local demonstrations.

The app does not collect real payment or card information.

## RCA events

Events are sent through `_vwo_push` and optionally posted to n8n. Every event contains:

- Event name
- ISO timestamp
- Application name
- Environment
- Commit SHA
- VWO variation
- Context-specific cart or checkout fields

Example event:

```json
{
  "event": "checkout_validation_error",
  "timestamp": "2026-11-27T12:00:00.000Z",
  "app": "haven-storefront-demo",
  "environment": "development",
  "commitSha": "abc123",
  "variation": "regression",
  "reason": "Second action required",
  "deliberatelyIntroduced": true
}
```

## Demo sequence

1. Run the control variation and complete an order.
2. Set `VITE_CHECKOUT_VARIATION=regression` and restart Vite.
3. Add an item and begin checkout.
4. Submit once to trigger the intentional extra-confirmation behavior.
5. Use synthetic traffic to generate a clearly labeled demo session.
6. Ask the n8n RCA agent which deployment/commit window and metrics correspond to the regression.

## Commands

- `npm run dev` — start local development server
- `npm run build` — type-check and produce a production build
- `npm run lint` — run ESLint
- `npm run test` — run Vitest utility tests
- `npm run preview` — preview the production build
