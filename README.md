# Parralax

The static homepage uses compiled Tailwind CSS and vanilla JavaScript. Rebuild after changing classes or source.css with `npx tailwindcss@3.4.17 -i source.css -o style.css --content ./index.html --minify`.

Vercel serves the site from the repository root. Set RESEND_API_KEY and CONTACT_FROM_EMAIL (a sender permitted by Resend) in Vercel. The audit function sends plain text to michael@parralax.dev and sets Reply-To to the visitor. The separate legacy contact API also needs CONTACT_TO_EMAIL. Never commit credentials.

Run `node --test tests/audit.test.js` with Node 22 or newer. The test simulates Resend without sending email. Run `vercel dev` for local integration. Successful submission means provider acceptance. Check the Resend delivery log for bounces. No separate lead database is maintained.

The projection dashboard and case studies use illustrative data. The calculator shows a 5–12% annualized revenue scenario.
