# PixelPilot

A thoughtful first-pass website design and accessibility analyzer.

## Current status
The first application scaffold is in place. The analyzer fetches a public HTML page and checks a small set of common signals. It is an early prototype, not a full WCAG audit or a visual design evaluator.

## Features
- URL-based audit of public HTML pages
- Document title and language checks
- Viewport and meta description checks
- Basic heading and landmark checks
- Image alternative text checks
- Heuristic button, link, and form-control name checks
- Prioritised findings with recommendations
- Responsive dashboard interface

## Run locally
Requirements: Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Notes and limitations
- The analyzer checks the HTML returned by the website. It does not execute client-side JavaScript.
- Checks are heuristic and can produce false positives or miss issues.
- The score is a prioritisation aid, not a standards certification.
- Only public HTTP and HTTPS pages are supported. Some sites block automated requests.
- Do not use the result as a substitute for keyboard, screen-reader, responsive, or manual accessibility testing.

## Roadmap
- [x] Initial dashboard and URL audit flow
- [x] First-pass HTML accessibility and structure checks
- [ ] Screenshot-based visual review
- [ ] Responsive breakpoint review
- [ ] Exportable audit reports
- [ ] Automated test coverage and CI

## Contributing
Issues and pull requests are welcome. For substantial changes, open an issue first to discuss the approach.

## License
MIT — see [LICENSE](LICENSE).
