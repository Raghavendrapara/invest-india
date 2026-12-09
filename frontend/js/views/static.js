import { html, raw, rupees, compactINR, setTitle, bar } from "../ui.js";
import { SCHEMES, NPS_VATSALYA_UPTAKE, US_MODEL, POLICY_PROPOSALS } from "../content/facts.js";
import { CONFIG } from "../config.js";

const srcList = (sources) => raw(sources.map(s => html`<a href="${s.url}" target="_blank" rel="noopener">${s.title}</a>`).join(" · "));

export function home(el) {
  setTitle("");
  el.innerHTML = html`
    <section class="hero">
      <div class="eyebrow">Open-source reference implementation</div>
      <h1>${CONFIG.tagline}</h1>
      <p class="lede">The US now gives every child an investment account that the government and philanthropists can fund directly. India already has a vehicle that could do the same: <strong>NPS Vatsalya</strong>. This sandbox shows, end to end, how a sponsor-funded version could work here. It uses synthetic data and moves no money.</p>
      <div class="cta-row">
        <a class="btn" href="#/sponsor">Try the sponsor console</a>
        <a class="btn secondary" href="#/learn">How it would work</a>
        <a class="btn secondary" href="#/claim">Look up a child's account</a>
      </div>
    </section>

    <h2>Four parts of the system</h2>
    <div class="grid cols-4">
      <div class="card"><div class="step-num">1</div><h3>The rail</h3><p class="small">An account in every child's name, created before anyone asks. In this sandbox, a mock registry and record-keeping agency stand in for it.</p></div>
      <div class="card"><div class="step-num">2</div><h3>Sponsors</h3><p class="small">A company or philanthropist picks a rule, such as “₹250 for every child born 2016–2024 in Aspirational Districts”, and sees its reach and cost before committing.</p></div>
      <div class="card"><div class="step-num">3</div><h3>The ledger</h3><p class="small">Money moves in cohort batches through a double-entry, idempotent ledger and is reconciled against the agency. Nothing gets credited twice.</p></div>
      <div class="card"><div class="step-num">4</div><h3>Claim and transparency</h3><p class="small">Guardians claim the dormant account. A public dashboard shows pledged, disbursed and unclaimed money by district.</p></div>
    </div>

    <div class="callout">
      <strong>Why this matters.</strong> ${NPS_VATSALYA_UPTAKE.text} That is small against India's child population. The vehicle exists; what's missing is a way for others to fund it and for families to find it.
      <div class="small muted">Source: ${srcList([NPS_VATSALYA_UPTAKE.source])}</div>
    </div>

    <h2>Who this is for</h2>
    <div class="grid cols-3">
      <div class="card"><h3>Policymakers</h3><p class="small">A working model of the rules and flows that would need to exist, with a <a href="#/about">design doc and policy note</a>.</p></div>
      <div class="card"><h3>Sponsors and CSR teams</h3><p class="small">See what a pledge would buy. <a href="#/pledge">Record a non-binding intent</a> to fund, if the rules allowed it.</p></div>
      <div class="card"><h3>Engineers</h3><p class="small">An open API contract, a browser mock and a Spring Boot backend you can fork. <a href="${CONFIG.repoUrl}" target="_blank" rel="noopener">Read the code</a>.</p></div>
    </div>`;
}

export function learn(el) {
  setTitle("Learn");
  const rows = (k) => raw(SCHEMES.map(s => html`<td>${s[k]}</td>`).join(""));
  el.innerHTML = html`
    <div class="eyebrow">Learn</div>
    <h1>What exists today, and what's missing</h1>
    <p class="lede">Three accounts already let Indian families save for a child. Only one, NPS Vatsalya, is market-linked and open to every child, which makes it the natural base for a sponsor-funded model.</p>

    <h2>Children's accounts in India</h2>
    <div class="table-wrap"><table>
      <thead><tr><th></th>${raw(SCHEMES.map(s => html`<th>${s.name}</th>`).join(""))}</tr></thead>
      <tbody>
        <tr><th>Who</th>${rows("who")}</tr>
        <tr><th>Minimum</th>${rows("minimum")}</tr>
        <tr><th>Maximum</th>${rows("maximum")}</tr>
        <tr><th>Invested in</th>${rows("investment")}</tr>
        <tr><th>Access</th>${rows("access")}</tr>
        <tr><th>At 18</th>${rows("at18")}</tr>
        <tr><th>Sponsor funding</th>${rows("sponsorFunding")}</tr>
        <tr><th>Sources</th>${raw(SCHEMES.map(s => html`<td class="small">${srcList(s.sources)}<br><span class="muted">checked ${s.verified}</span></td>`).join(""))}</tr>
      </tbody>
    </table></div>
    <p class="small muted">Rules and interest rates change. Confirm everything on the official source before acting.</p>

    <h2>The US model, in brief</h2>
    <ul>${raw(US_MODEL.points.map(p => html`<li>${p}</li>`).join(""))}</ul>
    <p class="small muted">Sources: ${srcList(US_MODEL.sources)} · checked ${US_MODEL.verified}</p>

    <h2>What India would need: proposals for discussion</h2>
    <div class="grid cols-2">${raw(POLICY_PROPOSALS.map((p, i) => html`<div class="card"><div class="step-num">${i + 1}</div><h3>${p.title}</h3><p class="small">${p.body}</p></div>`).join(""))}</div>
    <p class="small muted">These are proposals from this project, not current government policy.</p>`;
}

export function calculator(el) {
  setTitle("Calculator");
  el.innerHTML = html`
    <div class="eyebrow">Calculator</div>
    <h1>What a small start can grow into</h1>
    <p class="lede">A hypothetical illustration. Returns are not guaranteed and real accounts have their own rules, charges and limits.</p>
    <form id="calc" class="card">
      <div class="row">
        <div><label for="seed">One-time gift at birth <span class="hint">₹</span></label><input id="seed" type="number" min="0" step="50" value="250"></div>
        <div><label for="monthly">Family adds each month <span class="hint">₹</span></label><input id="monthly" type="number" min="0" step="50" value="500"></div>
        <div><label for="years">Years invested</label><input id="years" type="number" min="1" max="60" value="18"></div>
        <div><label for="rate">Assumed annual return <span class="hint">% (hypothetical)</span></label><input id="rate" type="number" min="0" max="20" step="0.5" value="8"></div>
      </div>
    </form>
    <div id="calc-out"></div>`;
  const f = el.querySelector("#calc");
  const out = el.querySelector("#calc-out");
  const render = () => {
    const seed = Math.max(0, +f.seed.value || 0), m = Math.max(0, +f.monthly.value || 0);
    const years = Math.min(60, Math.max(1, Math.round(+f.years.value || 1))), r = Math.max(0, +f.rate.value || 0) / 100;
    const mr = Math.pow(1 + r, 1 / 12) - 1;
    let bal = seed, contributed = seed;
    const yearly = [];
    for (let y = 1; y <= years; y++) {
      for (let k = 0; k < 12; k++) { bal = bal * (1 + mr) + m; contributed += m; }
      yearly.push({ y, bal, contributed });
    }
    const max = yearly[yearly.length - 1].bal;
    const seedOnly = seed * Math.pow(1 + r, years);
    out.innerHTML = html`
      <div class="grid cols-3" style="margin-top:1rem">
        <div class="card stat"><div class="label">Value after ${years} years</div><div class="value">${compactINR(max)}</div><div class="sub">${rupees(max)}</div></div>
        <div class="card stat"><div class="label">Total put in</div><div class="value">${compactINR(contributed)}</div><div class="sub">Growth: ${compactINR(max - contributed)}</div></div>
        <div class="card stat"><div class="label">The gift alone would become</div><div class="value">${rupees(seedOnly)}</div><div class="sub">with no family contributions</div></div>
      </div>
      <div class="table-wrap" style="margin-top:1rem"><table>
        <thead><tr><th>Year</th><th class="num">Put in</th><th class="num">Value</th><th style="width:40%"></th></tr></thead>
        <tbody>${raw(yearly.map(v => html`<tr><td>${v.y}</td><td class="num">${rupees(v.contributed)}</td><td class="num">${rupees(v.bal)}</td><td>${bar(v.bal, max, `Year ${v.y}`)}</td></tr>`).join(""))}</tbody>
      </table></div>`;
  };
  f.addEventListener("input", render);
  render();
}
export function agents(el) {
  setTitle("Agents");
  el.innerHTML = html`
    <div class="eyebrow">Agents</div>
    <h1>Agents that keep the site accurate and findable</h1>
    <p class="lede">Finance content is held to the strictest quality bar by search engines, and a wrong fact about a government scheme can hurt a family. So agents here draft and check; a person approves anything that gets published.</p>
    <div class="grid cols-2">
      <div class="card"><h3>Circular watcher</h3><p class="small">Watches PFRDA, NPS Trust, the National Savings Institute and Finance Ministry pages. When a rule changes, it opens a pull request against <code>js/content/facts.js</code> with the diff and the source.</p><span class="pill">planned</span></div>
      <div class="card"><h3>Content freshness auditor</h3><p class="small">Fails the build if any fact has no source or was last checked more than 90 days ago.</p><span class="pill">planned</span></div>
      <div class="card"><h3>Technical SEO auditor</h3><p class="small">Checks titles, descriptions, structured data, sitemap, page speed and Hindi/regional language versions, and files issues with fixes.</p><span class="pill">planned</span></div>
      <div class="card"><h3>Outreach drafter</h3><p class="small">Drafts posts and explainers from new facts and dashboard numbers. A person reviews and posts; the agent never posts on its own.</p><span class="pill">planned</span></div>
    </div>
    <h2>Success metric</h2>
    <p>Not traffic. The agents are judged on <strong>guardians reaching the official enrolment page</strong>, <strong>intent pledges recorded</strong>, and <strong>facts kept current</strong>.</p>
    <h2>Example run (illustrative)</h2>
    <div class="log">${raw(`<span class="m">[circular-watcher] 2026-12-09T06:00Z</span>
<span class="k">fetch</span>  pfrda.org.in/.../nps-vatsalya          200  unchanged
<span class="k">fetch</span>  npstrust.org.in/.../FAQs_NPS_Vatsalya   200  <span class="w">changed</span>
<span class="k">diff</span>   "minimum annual contribution" ₹1,000 → ₹250
<span class="k">check</span>  facts.js nps-vatsalya.minimum already says ₹250  → no PR needed
<span class="m">[freshness] 3 schemes, 0 stale, 0 missing sources</span>
<span class="m">[seo] 1 issue: hash routes are not separately indexable → see docs/architecture.md §6</span>`)}</div>`;
}

export function about(el) {
  setTitle("About");
  const doc = (p) => `${CONFIG.repoUrl}/blob/main/${p}`;
  el.innerHTML = html`
    <div class="eyebrow">About</div>
    <h1>About this project</h1>
    <p class="lede">An open-source, independent proof of concept. It is not affiliated with PFRDA, NPS Trust, the Government of India or Invest America, and it does not collect money or identity data.</p>
    <h2>Read the design</h2>
    <ul>
      <li><a href="${doc("docs/architecture.md")}" target="_blank" rel="noopener">Architecture</a>: components, data model, ledger, reconciliation, and what changes for production.</li>
      <li><a href="${doc("docs/policy-note.md")}" target="_blank" rel="noopener">Policy note</a>: what rule changes would make a sponsor-funded model possible.</li>
      <li><a href="${doc("docs/api/openapi.yaml")}" target="_blank" rel="noopener">API contract</a>: shared by the browser mock and the Spring Boot backend.</li>
    </ul>
    <h2>Disclaimers</h2>
    <ul class="small">
      <li>All district figures, claim rates and indices are <strong>synthetic</strong>. District names are real; the “Aspirational District” flag follows NITI Aayog's programme for the districts included.</li>
      <li>Child IDs (like <code>SIM-BR-ARAR-2019-000123</code>) are made up and correspond to no real person.</li>
      <li>Nothing here is financial, legal or tax advice. Scheme facts link to their sources and may change.</li>
    </ul>
    <h2>Fork it, take it over</h2>
    <p>The code is open source. If an institution wants to adopt or run this, the design docs are written to be handed over. Contributions are welcome on <a href="${CONFIG.repoUrl}" target="_blank" rel="noopener">GitHub</a>.</p>`;
}
