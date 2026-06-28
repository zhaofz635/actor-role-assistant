# Deployment Guide

Actor Role Assistant is currently a local Node.js web app. It can be deployed to any environment that supports Node.js 18+.

## Local Release

```bash
cd actor-role-assistant
npm start
```

Open:

```text
http://localhost:5177
```

## Environment Variables

| Variable | Required | Default | Description |
|---|---:|---|---|
| `PORT` | No | `5177` | Local server port |
| `DASHSCOPE_API_KEY` | No | empty | Alibaba Cloud DashScope API key |
| `QWEN_API_KEY` | No | empty | Alternative key variable name |
| `QWEN_MODEL` | No | `qwen-plus` | Qwen model name |
| `QWEN_BASE_URL` | No | DashScope public compatible endpoint | Qwen-compatible base URL |
| `DASHSCOPE_WORKSPACE_ID` | No | empty | Optional workspace ID for dedicated endpoint |
| `QWEN_TIMEOUT_MS` | No | `120000` | Model request timeout |

## Deploy on a Server

Example:

```bash
git clone https://github.com/your-name/actor-role-assistant.git
cd actor-role-assistant
DASHSCOPE_API_KEY=your_api_key PORT=5177 npm start
```

Use a process manager such as `pm2` or a system service for long-running deployment.

## Reverse Proxy

If exposing publicly, put the app behind a reverse proxy such as Nginx or Caddy and enable HTTPS.

Important:

- do not expose API keys in frontend code;
- keep `DASHSCOPE_API_KEY` on the server only;
- add access control before production use.

## Static Hosting Limitation

The app cannot be fully deployed as static files only because Qwen calls are made from the backend to protect API keys. Static hosting can serve the UI, but `/api/status`, `/api/analyze`, and `/api/ask` require a server.

## Production Hardening Checklist

- Add authentication if used by multiple users.
- Add request size limits.
- Add rate limiting.
- Store analysis history only with user consent.
- Avoid logging full private scripts in production.
- Configure HTTPS.
- Monitor model usage and billing.
