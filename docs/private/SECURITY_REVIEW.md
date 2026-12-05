# Private security review

Local author review material. Do not copy to public/ or render on website routes. Excluded from static export; Markdown files in a Git repository are not access-controlled. Keep this repository private if confidentiality is needed.

- ChurchFlow inspected revision tracks `backend/.env.production` (confirmed by the Git tree; contents intentionally not fetched). Treat it as potentially exposed: review locally, identify any live values, rotate affected credentials if present, then remove sensitive configuration from tracking and assess Git history. Removing a file alone does not revoke a secret. Application repository changes are outside this task.
- ChurchFlow member provisioning includes a fixed temporary password and generic errors. Replace with expiring account activation and server-side validation. No password values reproduced.
- POS seeds default accounts and retains plaintext/SHA-256 compatibility; plan unique first-run provisioning and a migration deadline. The browser HTTP server binds all interfaces, sessions are held in memory and the browser keeps a token. Review TLS, binding, firewall, session invalidation and authorization before network deployment.
- Clinical referralSpecialty is not included in identifier screening. Browser case storage is not encrypted or protected from same-origin scripts. Regex screening cannot guarantee anonymisation. Use synthetic data for demos; do not enter real patient details.
- TradeFlow deploy uses a mutable latest image and rebuild/reset on the VPS. Review immutable release IDs and recovery. Existing logging is useful but does not establish alerting or complete redaction coverage.

No secrets, private data or configuration values were copied into this report.
