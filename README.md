# Actor Role Assistant

[中文文档](./README.zh-CN.md) · [English UI](./public/index-en.html) · [中文界面](./public/index.html)

Actor Role Assistant is a lightweight web MVP for script context understanding and role-state visualization. It helps actors move from a local scene excerpt to a playable role state: given circumstances, before-scene state, objective, obstacles, tactics, subtext, emotional progression, and actor-focused Q&A.

The project is designed for acting training, rehearsal preparation, audition scene work, and research prototypes around drama script understanding.

## Features

- Upload or paste a text script.
- Automatically parse scenes, characters, dialogue, and action notes.
- Select one scene and one character.
- Generate a role-state card for the selected character.
- Annotate key line intentions and subtext.
- Visualize the character's emotion curve.
- Ask actor-focused questions about objectives, relationships, emotion sources, and line motivation.
- Use Qwen through DashScope when configured.
- Fall back to local heuristic analysis when no model API key is available.
- Provide both Chinese and English user interfaces.

## Demo Pages

After starting the server:

- Chinese UI: `http://localhost:5177/`
- English UI: `http://localhost:5177/index-en.html`

## Quick Start

Requirements:

- Node.js 18 or later
- No npm dependencies are required for the default local version

Run:

```bash
cd actor-role-assistant
npm start
```

Open:

```text
http://localhost:5177
```

## Enable Qwen Analysis

Without an API key, the app uses local heuristic analysis. To enable Qwen through Alibaba Cloud DashScope:

```bash
DASHSCOPE_API_KEY=your_api_key npm start
```

Optional model selection:

```bash
DASHSCOPE_API_KEY=your_api_key QWEN_MODEL=qwen-plus npm start
```

Optional timeout for longer scripts:

```bash
DASHSCOPE_API_KEY=your_api_key QWEN_TIMEOUT_MS=180000 npm start
```

Default compatible endpoint:

```text
https://dashscope.aliyuncs.com/compatible-mode/v1
```

If your Alibaba Cloud Model Studio workspace requires a dedicated endpoint:

```bash
DASHSCOPE_API_KEY=your_api_key QWEN_BASE_URL=https://your-workspace-id.cn-beijing.maas.aliyuncs.com/compatible-mode/v1 npm start
```

## Recommended Script Format

```text
Scene 1 Living Room Night
[Maya sits alone on the sofa. Two cups of tea have gone cold.]
Maya: You're home early.
Ethan: Traffic was light.
Maya: Who cancelled it?

Scene 2 Bedroom Late Night
Ethan: Did you go through my coat?
Maya: I was looking for the keys.
```

Chinese scene labels such as `第一场`, `第二场`, and English labels such as `Scene 1`, `S1` are supported.

## Project Structure

```text
actor-role-assistant/
├── public/
│   ├── index.html        # Chinese UI
│   ├── index-en.html     # English UI
│   ├── app.js            # Chinese UI logic
│   ├── app-en.js         # English UI logic
│   └── styles.css        # Shared styles
├── docs/
│   ├── ARCHITECTURE.md
│   ├── API.md
│   ├── DEPLOYMENT.md
│   ├── DEVELOPMENT.md
│   └── USER_GUIDE.md
├── server.js             # Node.js HTTP server and Qwen integration
├── package.json
├── README.md
└── README.zh-CN.md
```

## Documentation

- [User Guide](./docs/USER_GUIDE.md)
- [Architecture](./docs/ARCHITECTURE.md)
- [API Reference](./docs/API.md)
- [Development Guide](./docs/DEVELOPMENT.md)
- [Deployment Guide](./docs/DEPLOYMENT.md)
- [Contributing Guide](./CONTRIBUTING.md)
- [Security Notes](./SECURITY.md)

## Common Errors

- `Access denied ... overdue-payment`: the Alibaba Cloud account may have billing or quota issues.
- `Workspace endpoint is invalid`: use the public DashScope endpoint or verify workspace ID and region.
- `This operation was aborted`: increase `QWEN_TIMEOUT_MS`.
- `fetch failed` or `Connect Timeout Error`: check network access and `QWEN_BASE_URL`.

## License

This project is open-sourced under the [MIT License](./LICENSE).
