# Pehla Nivesh: a first investment for every Indian child

**Open-source reference implementation (sandbox).** It shows how India could give every child a funded investment account, the way the US now does with 530A accounts, with NPS Vatsalya as the base.

**Live sandbox:** https://raghavendrapara.github.io/invest-india/

> Simulation only. Synthetic data, mock rails, no real money, no identity data. Not affiliated with PFRDA, NPS Trust, the Government of India or Invest America.

## What you can do in the sandbox

- **Sponsor console**: define a rule such as "₹250 per child born 2016–2024 in Aspirational Districts" and see how many children it reaches, what it costs, and where the money goes. Budget caps fund the most deprived districts first.
- **Ledger**: disburse in cohort batches to a mock record-keeping agency. Watch rejections, safe retries, idempotent replays and reconciliation.
- **Transparency**: pledged, disbursed, claimed and unclaimed by district.
- **Claim**: look up a sandbox child ID, see its gifts, claim it as guardian.
- **Pledge**: record a non-binding intent to fund, if the rules allowed it.
- **Learn / Calculator**: sourced comparison of NPS Vatsalya, Sukanya Samriddhi and PPF, plus a growth illustration.

## Repository layout

| Path | What |
|---|---|
| `frontend/` | Static site (vanilla JS, no build step). Runs entirely in the browser using `js/api/mock.js`. |
| `backend/` | Spring Boot 3 / Java 21 implementation of the same API. |
| `docs/api/openapi.yaml` | The contract both sides implement. |
| `docs/architecture.md` | Design, guarantees, and what changes for production. |
| `docs/policy-note.md` | The rule changes that would make this real. |
| `frontend/js/content/facts.js` | Every scheme fact with source and check date (input for the planned freshness agent). |
| `scripts/` | Synthetic data generator and the JS→Java parity fixture generator. |

## Run it

```bash
cd frontend && python3 -m http.server 8765          # sandbox with in-browser mock
cd backend  && mvn spring-boot:run                   # real API on :8080
```

To point the site at the backend, set `apiBase: "http://localhost:8080/api"` in `frontend/js/config.js`. The project name is set there too.

## Status

- [x] Sandbox UI with in-browser mock, deployed to GitHub Pages
- [x] Spring Boot backend implementing the contract, with parity tests against the JS mock
- [ ] Persistent backend (Postgres, outbox, scheduled reconciliation)
- [ ] Agents: circular watcher, freshness auditor, SEO auditor, outreach drafter
- [ ] Pre-rendered pages for SEO, Hindi and regional languages

## Contributing / taking over

Issues and pull requests are welcome. The design docs are written so that an institution could adopt or run this. Licensed under Apache-2.0.
