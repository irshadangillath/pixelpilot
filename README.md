# PixelPilot

**A first-pass website experience checker for designers and builders.**

PixelPilot inspects the HTML returned by a public website and surfaces practical signals around page structure, basic accessibility and mobile setup. It is designed as a useful starting point for a human review—not as an automated accessibility certification.

## What it checks

- Document title and declared language
- Mobile viewport and meta description
- Primary heading count and common semantic landmarks
- Image alternative-text attributes
- Obvious unnamed buttons and links
- Form controls without a detected accessible name
- A prioritised report with plain-language recommendations

## Run locally

Requirements: Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Project checks

```bash
npm run test       # security-focused unit tests
npm run typecheck  # TypeScript validation
npm run check      # tests + typecheck
npm run build      # production build
```

GitHub Actions runs these checks and a production build for pushes to `main` and pull requests.

## Safety and privacy

- The analyzer only accepts HTTP and HTTPS URLs and blocks non-public IP ranges.
- DNS results are validated and the outbound connection is pinned to a validated address to mitigate DNS-rebinding SSRF.
- Redirects are not followed; each submitted URL is checked independently.
- HTML responses are limited to 1 MB and the outbound request has a 10-second timeout.
- PixelPilot does not require an account and does not intentionally persist submitted URLs or fetched page contents.
- Do not submit private, authenticated, or sensitive URLs.

## Known limitations

- PixelPilot checks the HTML returned by the server; it does not execute client-side JavaScript or inspect the rendered page.
- Checks are heuristic. They can produce false positives and miss issues.
- The score is a prioritisation aid, not a WCAG conformance score or certification.
- The analyzer does not replace keyboard, screen-reader, responsive, usability, or expert accessibility testing.
- Some websites block automated requests or return content that differs from what a browser displays.

## Roadmap

- [x] Dashboard and URL audit flow
- [x] First-pass HTML structure and accessibility heuristics
- [x] SSRF hardening, request timeout and response-size limit
- [x] Security-focused unit tests and continuous integration
- [ ] Browser-rendered checks for client-side applications
- [ ] Screenshot-based visual review
- [ ] Exportable audit reports
- [ ] Broader accessibility test coverage

## Contributing

Issues and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) before submitting a change. Please report security vulnerabilities privately as described in [SECURITY.md](SECURITY.md).

## License

MIT — see [LICENSE](LICENSE).
