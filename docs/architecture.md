# Architecture

Pehla Nivesh is a reference implementation of **sponsor-funded children's investment accounts** for India. Its job is to make one argument concrete: the flows needed for an Indian version of the US 530A model are buildable, and here is what they look like.

It is a simulation. It uses synthetic data, mock rails, and moves no money.

## 1. The model in one paragraph

A **rail** holds an account in every child's name, created before anyone asks. **Sponsors** fund cohorts of children by rule (for example "₹250 for every child born 2016–2024 in Aspirational Districts"). Money moves from the sponsor to a central **record-keeping agency** in cohort batches, through a **double-entry, idempotent ledger** that is **reconciled** against the agency. **Guardians** later claim the dormant account. A **public dashboard** shows pledged, disbursed and unclaimed money by district.

In the US, Treasury is the rail. In India the closest existing vehicle is NPS Vatsalya, run under PFRDA with central record-keeping agencies (CRAs). See [policy-note.md](policy-note.md) for the rule changes that would be needed.

## 2. Components

```
                 ┌──────────────────────────── frontend/ (static, GitHub Pages) ───────────────────────────┐
                 │  Learn · Calculator · Sponsor console · Ledger · Transparency · Claim · Pledge · Agents │
                 │                          js/api/client.js                                              │
                 │             ┌───────────────┴────────────────┐                                         │
                 │   apiBase = null                       apiBase = URL                                   │
                 │   js/api/mock.js (localStorage)        fetch → backend                                 │
                 └─────────────┬──────────────────────────────────┬───────────────────────────────────────┘
                               │ same contract: docs/api/openapi.yaml
                 ┌─────────────┴──────────────────────────────────┴──────────────── backend/ (Spring Boot) ┐
                 │ web/SandboxController ─► service/SandboxService ─► domain/QuoteEngine                   │
                 │                                   │              domain/SimId, Hashing                  │
                 │                                   └─► domain/AgencyGateway (port) ◄─ MockAgencyGateway  │
                 │ service/DistrictRepository ◄─ frontend/data/districts.json (bundled at build)           │
                 └─────────────────────────────────────────────────────────────────────────────────────────┘
```

* **One contract, two implementations.** The browser mock lets the site run on free static hosting today. Flip `apiBase` in `frontend/js/config.js` and the same UI talks to the Spring backend.
* **One domain, two languages, proven equal.** `frontend/js/api/core.js` and `backend/.../domain/QuoteEngine.java` implement the same targeting algorithm. `scripts/make_parity_fixture.mjs` records the JS results; `QuoteEngineParityTest` fails the build if Java disagrees.
* **One dataset.** `frontend/data/districts.json` is bundled into the backend jar by Maven, so there is no second copy to drift.

## 3. Data model

| Concept | Key | Notes |
|---|---|---|
| District | `code` e.g. `BR-ARAR` | Real names; Aspirational flag per NITI Aayog for the districts included. Counts, development index and claim rates are **synthetic**. |
| Cohort | `(districtCode, birthYear)` | The unit money moves in. Real systems would key on a registry, not a census estimate. |
| Child (sandbox) | `SIM-<district>-<year>-<serial>` | Derived, never stored. Serial 1..cohort size. A partially funded cohort funds serials 1..N. |
| Campaign | `CMP-nnnnn` | A targeting rule plus its computed allocations. Statuses: `PLEDGED → PARTIALLY_DISBURSED → DISBURSED`. |
| Batch | `campaignId:district:year` | One bulk-credit instruction to the agency. |
| Ledger line | `LE-nnnnn`, grouped by `txnId` | Every confirmed batch writes `DEBIT SPONSOR:<campaign>` and `CREDIT COHORT:<district>:<year>`. |

Why cohorts and not individual children: a sponsor funding 1.5 crore children should not create 1.5 crore transfers. Bulk cohort credits are also how a sponsor-funded scheme would most plausibly interface with a CRA.

## 4. Targeting algorithm

1. Filter districts: Aspirational only, max development index, states.
2. Order most-deprived first: `developmentIndex` ascending, then `code`.
3. Walk birth years ascending inside each district.
4. Without a budget cap, fund every cohort. With one, fund cohorts in that order until the money runs out; the last cohort may be partial.

The ordering is a policy choice, not a technical one. It is written down here so it can be argued with.

## 5. Money movement guarantees

* **Idempotency.** `POST /campaigns/{id}/disburse` requires an `Idempotency-Key`. A repeated key returns the stored result with `replayed: true` and writes nothing. The ledger page has a "Simulate network retry" button that does exactly this.
* **No double credit across keys.** Batch status is tracked per `batchId`. A new disbursement request skips batches already `CONFIRMED`, so "retry failed batches" is safe to press repeatedly.
* **Agency failures are first-class.** The mock agency rejects about 1 in 7 batches on the first attempt. Rejected batches write no ledger lines and show up in reconciliation.
* **Reconciliation.** Two checks: ledger credits equal agency-confirmed totals, and ledger debits equal credits.

## 6. What changes for production

| Sandbox | Production |
|---|---|
| In-memory state, `synchronized` methods | Postgres. Unique constraints on `idempotency_key` and `batch_id`; ledger lines append-only; one DB transaction per batch confirmation. |
| Synchronous agency call | Outbox pattern: write the batch, publish to a queue (Kafka), a worker submits to the CRA, the CRA's confirmation file or callback updates status. Reconciliation runs as a scheduled job against the CRA's daily statement. |
| `MockAgencyGateway` | Adapter to the CRA's bulk-credit interface, behind the same `AgencyGateway` port. |
| Synthetic districts | Civil Registration System or APAAR as the registry of children; Census/NFHS for targeting indicators. |
| Sandbox IDs | Guardian authentication via an official identity service (e.g. DigiLocker). The site itself never stores identity numbers. |
| Hash routes (`#/learn`) | Pre-rendered static pages per route so each is separately indexable. This is the first job of the SEO work. |
| Pledges in localStorage | Consent-based storage with verification and a privacy policy, or none at all. |

## 7. Agents (planned)

Agents draft and check; a person approves anything published. Finance content about government schemes is held to the strictest quality bar by search engines, and a wrong fact can hurt a family.

* **Circular watcher**: monitors PFRDA, NPS Trust, NSI and Finance Ministry pages and opens a PR against `frontend/js/content/facts.js` when a rule changes.
* **Freshness auditor**: CI check that fails if any fact lacks a source or is older than 90 days.
* **Technical SEO auditor**: titles, descriptions, structured data, sitemap, speed, Hindi and regional versions.
* **Outreach drafter**: drafts posts from new facts and dashboard numbers; never posts on its own.

Success is measured by guardians reaching official enrolment pages, intent pledges, and facts kept current, not raw traffic.

## 8. Running locally

```bash
# Frontend with the in-browser mock
cd frontend && python3 -m http.server 8765    # open http://localhost:8765

# Backend
cd backend && mvn spring-boot:run              # API on http://localhost:8080/api
# then set apiBase: "http://localhost:8080/api" in frontend/js/config.js

# Regenerate synthetic data / parity fixture
python3 scripts/generate_districts.py frontend/data/districts.json
node scripts/make_parity_fixture.mjs
```
