# Security Notes

## API Keys

Never commit real API keys. The app reads model credentials from environment variables:

```bash
DASHSCOPE_API_KEY=your_api_key npm start
```

The key is used only on the backend. Do not move it into browser-side JavaScript.

## Script Privacy

Scripts may contain private or copyrighted material. If Qwen is enabled, selected scene content and nearby context are sent to the configured model endpoint for analysis.

Before production deployment:

- inform users that script text may be sent to a model provider;
- avoid logging full script content;
- add access control;
- consider data retention policies.

## Public Deployment

If deploying on the public internet:

- enable HTTPS;
- add authentication;
- add rate limiting;
- add request size limits;
- monitor model usage and billing;
- keep dependencies and Node.js updated.

## Reporting Issues

For now, report security concerns privately to the repository owner before opening a public issue.
