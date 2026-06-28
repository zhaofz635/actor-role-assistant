# Development Guide

## Requirements

- Node.js 18+
- A modern browser
- Optional: Alibaba Cloud DashScope API key for Qwen analysis

No npm package installation is required in the current MVP because the app uses Node.js built-in `fetch` and `http`.

## Run Locally

```bash
cd actor-role-assistant
npm start
```

## Run With Qwen

```bash
DASHSCOPE_API_KEY=your_api_key npm start
```

Optional:

```bash
QWEN_MODEL=qwen-plus
QWEN_TIMEOUT_MS=180000
QWEN_BASE_URL=https://dashscope.aliyuncs.com/compatible-mode/v1
```

## Useful Commands

Syntax check:

```bash
node --check server.js
node --check public/app.js
node --check public/app-en.js
```

Start on a different port:

```bash
PORT=5178 npm start
```

## Code Organization

### `server.js`

Contains:

- static file serving;
- API routes;
- Qwen request logic;
- local fallback analysis;
- prompt construction.

### `public/app.js`

Chinese UI logic:

- parse script text;
- update dropdowns;
- send analysis requests;
- render Chinese labels.

### `public/app-en.js`

English UI logic:

- same behavior as `app.js`;
- English interface strings;
- English sample script.

### `public/styles.css`

Shared responsive visual design.

## Adding a New Model Provider

Recommended approach:

1. Add provider-specific environment variables.
2. Add a `callProvider()` function.
3. Normalize provider output into plain text.
4. Keep the existing analysis JSON schema unchanged.
5. Preserve fallback behavior.

## Prompt Development

The analysis prompt should keep actor needs at the center:

- avoid generic plot summaries;
- analyze one selected character;
- emphasize objective, obstacle, tactic, subtext, and emotional movement;
- require strict JSON output.

## Internationalization Notes

The MVP currently uses separate HTML and JS files:

- Chinese: `index.html` + `app.js`
- English: `index-en.html` + `app-en.js`

For a larger project, consider moving UI strings into a shared i18n dictionary to reduce duplication.
