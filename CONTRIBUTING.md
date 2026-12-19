# Contributing

Thanks for helping make PixelPilot more useful and accessible.

## Before you start

- Search existing issues before opening a new one.
- For a substantial change, open an issue first to discuss the approach.
- Keep pull requests focused and explain the user problem they solve.
- Never include credentials, private URLs, or personal data in tests or screenshots.

## Local setup

Requirements: Node.js 20 or newer.

```bash
npm install
npm run dev
```

## Checks before opening a pull request

```bash
npm run check
npm run build
```

Please include tests for security-sensitive or behaviour-changing code. Keep the README's limitations accurate: the current analyzer inspects returned HTML and is not a full WCAG audit.
