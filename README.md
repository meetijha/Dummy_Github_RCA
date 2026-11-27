# Haven — RCA Demo Storefront

A React/Vite demo storefront for n8n RCA workflows. It includes catalog filtering, a cart, a simulated checkout, n8n webhook events, commit/deployment metadata, and a reversible checkout regression.

## Run locally

```sh
npm install
npm run dev
```

Open the Vite URL printed in the terminal.

## Configuration

Copy `.env.example` to `.env.local` and set:

- `VITE_CHECKOUT_VARIATION`: `control` or `regression`.
- `VITE_N8N_WEBHOOK_URL`: optional n8n webhook URL.
- `VITE_COMMIT_SHA`: commit SHA attached to every RCA event.
- `VITE_BUILD_TIMESTAMP`: deployment build timestamp.

Restart Vite after changing environment variables.

The app does not collect real payment or card information.

## RCA events

Events are optionally posted to n8n. Every event contains:

- Event name
- ISO timestamp
- Application name
- Environment
- Commit SHA
- Checkout variation
- Context-specific cart or checkout fields

## Demo sequence

1. Run the control variation and complete an order.
2. Set `VITE_CHECKOUT_VARIATION=regression` and restart Vite.
3. Add an item and begin checkout.
4. Use synthetic traffic to generate a clearly labeled demo session.
5. Ask the n8n RCA agent which deployment or commit window corresponds to the regression.

## Commands

- `npm run dev` — start local development server
- `npm run build` — type-check and produce a production build
- `npm run lint` — run ESLint
- `npm run test` — run Vitest utility tests
- `npm run preview` — preview the production build
