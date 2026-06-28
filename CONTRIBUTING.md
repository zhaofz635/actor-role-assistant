# Contributing

Thank you for considering a contribution to Actor Role Assistant.

## Development Setup

```bash
git clone https://github.com/your-name/actor-role-assistant.git
cd actor-role-assistant
npm start
```

## Before Submitting Changes

Run syntax checks:

```bash
node --check server.js
node --check public/app.js
node --check public/app-en.js
```

Manual smoke test:

1. Open `http://localhost:5177/`.
2. Load the sample script.
3. Select a scene and character.
4. Generate role state.
5. Open `http://localhost:5177/index-en.html`.
6. Repeat the same flow in English.

## Contribution Areas

- Better script parsing for more formats.
- PDF and DOCX ingestion.
- Relationship graph visualization.
- Persistent project storage.
- Multi-language prompt and output support.
- Additional model providers.
- Accessibility improvements.
- Test coverage.

## Style Guidelines

- Keep the MVP lightweight.
- Do not place API keys in frontend code.
- Preserve local fallback behavior.
- Keep actor-facing output practical and playable.
- Avoid generic plot-summary features unless they support role-state analysis.

## Pull Request Checklist

- Explain the user-facing change.
- Include screenshots for UI changes when possible.
- Update documentation if behavior changes.
- Confirm both Chinese and English pages still load.
