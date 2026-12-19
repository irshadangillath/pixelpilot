# Security Policy

## Supported versions

Security fixes are applied to the latest version on the `main` branch. This is an early-stage project; no older release line is currently supported.

## Reporting a vulnerability

Please do not report exploitable vulnerabilities in a public issue. Use GitHub's **Report a vulnerability** feature on this repository to send a private security advisory. Include the affected file or endpoint, impact, and reproducible steps where possible.

Please allow the maintainer reasonable time to investigate and prepare a fix before public disclosure.

## Scope

PixelPilot accepts URLs and makes outbound requests to public websites. SSRF prevention, request timeouts, response-size limits, and safe handling of untrusted HTML are security-sensitive parts of the application.
