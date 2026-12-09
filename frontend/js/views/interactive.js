import { api } from "../api/client.js";
import { html, raw, rupees, num, compactINR, compactNum, bar, errorBox, newKey, setTitle } from "../ui.js";

const PRESETS = {
  dell: { label: "₹250 per child, born 2016–2024, Aspirational Districts", v: { amountPerChild: 250, birthYearFrom: 2016, birthYearTo: 2024, aspirationalOnly: true, maxDevelopmentIndex: "", budgetCap: "", sponsorName: "Example Family Foundation" } },
  newborn: { label: "₹1,000 seed for every child born 2025", v: { amountPerChild: 1000, birthYearFrom: 2025, birthYearTo: 2025, aspirationalOnly: false, maxDevelopmentIndex: "", budgetCap: "", sponsorName: "Example Newborn Seed" } },
  csr: { label: "₹500 per child, ₹50 crore budget, most deprived first", v: { amountPerChild: 500, birthYearFrom: 2009, birthYearTo: 2025, aspirationalOnly: false, maxDevelopmentIndex: "", budgetCap: 500000000, sponsorName: "Example Ltd (CSR)" } },
};

function readRequest(f) {
  const int = (x) => (x === "" || x == null ? null : Math.round(Number(x)));
  return {
    sponsorName: f.sponsorName.value.trim(),
    amountPerChild: int(f.amountPerChild.value),
    birthYearFrom: int(f.birthYearFrom.value),
    birthYearTo: int(f.birthYearTo.value),
    aspirationalOnly: f.aspirationalOnly.checked,
    maxDevelopmentIndex: int(f.maxDevelopmentIndex.value),
    states: [...f.querySelectorAll('input[name="state"]:checked')].map(i => i.value),
    budgetCap: int(f.budgetCap.value),
  };
}

function byDistrict(allocations, districts) {
  const dmap = new Map(districts.map(d => [d.code, d]));
  const agg = new Map();
  for (const a of allocations) {
    const x = agg.get(a.districtCode) || { code: a.districtCode, children: 0, amount: 0 };
    x.children += a.children; x.amount += a.amount;
    agg.set(a.districtCode, x);
  }
  return [...agg.values()].map(x => ({ ...x, d: dmap.get(x.code) })).sort((a, b) => b.amount - a.amount);
}

export async function sponsor(el) {
  setTitle("Sponsor console");
  const districts = await api.getDistricts();
  const states = [...new Set(districts.map(d => d.state))].sort();
  el.innerHTML = html`
    <div class="eyebrow">Sponsor console</div>
    <h1>Design a campaign, see its reach</h1>
    <p class="lede">Pick a rule for which children a gift should reach. The engine finds every matching cohort (district × birth year), funds the most deprived districts first when there's a budget cap, and prices it. Nothing is charged.</p>
    <div class="cta-row" style="margin:0 0 1rem">${raw(Object.entries(PRESETS).map(([k, p]) => html`<button class="btn secondary small" data-preset="${k}">${p.label}</button>`).join(""))}</div>
    <form id="cf" class="card" novalidate>
      <div class="row">
        <div><label for="sponsorName">Sponsor name</label><input id="sponsorName" name="sponsorName" value="Example Family Foundation" maxlength="80"></div>
        <div><label for="amountPerChild">Gift per child <span class="hint">₹</span></label><input id="amountPerChild" name="amountPerChild" type="number" min="1" value="250"></div>
        <div><label for="birthYearFrom">Born from</label><input id="birthYearFrom" name="birthYearFrom" type="number" min="2009" max="2025" value="2016"></div>
        <div><label for="birthYearTo">Born to</label><input id="birthYearTo" name="birthYearTo" type="number" min="2009" max="2025" value="2024"></div>
      </div>
      <div class="row" style="margin-top:.9rem">
        <div><label for="maxDevelopmentIndex">Max development index <span class="hint">0–100, synthetic; blank = any</span></label><input id="maxDevelopmentIndex" name="maxDevelopmentIndex" type="number" min="0" max="100"></div>
        <div><label for="budgetCap">Budget cap <span class="hint">₹; blank = no cap</span></label><input id="budgetCap" name="budgetCap" type="number" min="1"></div>
        <div style="align-self:end"><label class="check"><input type="checkbox" name="aspirationalOnly" checked> Aspirational Districts only</label></div>
      </div>
      <fieldset style="margin-top:.9rem"><legend>States <span class="hint">none ticked = all</span></legend>
        <div class="states">${raw(states.map(s => html`<label class="check"><input type="checkbox" name="state" value="${s}"> ${s}</label>`).join(""))}</div>
      </fieldset>
    </form>
    <div id="quote" aria-live="polite"></div>`;

  const f = el.querySelector("#cf");
  const out = el.querySelector("#quote");
  let seq = 0, timer;
  const run = async () => {
    const my = ++seq;
    try {
      const req = readRequest(f);
      const q = await api.quoteCampaign(req);
      if (my !== seq) return;
      const rows = byDistrict(q.allocations, districts);
      const max = rows[0]?.amount || 0;
      out.innerHTML = html`
        <div class="grid cols-4" style="margin-top:1rem">
          <div class="card stat"><div class="label">Children matching the rule</div><div class="value">${compactNum(q.eligibleChildren)}</div></div>
          <div class="card stat"><div class="label">Children funded</div><div class="value">${compactNum(q.fundedChildren)}</div><div class="sub">${q.eligibleChildren ? ((q.fundedChildren / q.eligibleChildren) * 100).toFixed(1) : 0}% of matches</div></div>
          <div class="card stat"><div class="label">Total cost</div><div class="value">${compactINR(q.totalCost)}</div><div class="sub">${rupees(q.totalCost)}</div></div>
          <div class="card stat"><div class="label">Districts reached</div><div class="value">${num(q.districtsCovered)}</div><div class="sub">${num(q.allocations.length)} cohort batches</div></div>
        </div>
        <div class="cta-row"><button class="btn" id="pledge-btn" ${q.fundedChildren ? "" : "disabled"}>Pledge this campaign (simulated)</button></div>
        <div id="pledge-msg"></div>
        <h2>Where the money goes</h2>
        ${rows.length ? raw(html`<div class="table-wrap"><table>
          <thead><tr><th>District</th><th>State</th><th class="num">Dev. index</th><th class="num">Children</th><th class="num">Amount</th><th style="width:25%"></th></tr></thead>
          <tbody>${raw(rows.map(r => html`<tr><td>${r.d.name} ${r.d.aspirational ? raw('<span class="pill asp">Aspirational</span>') : ""}</td><td>${r.d.state}</td><td class="num">${r.d.developmentIndex}</td><td class="num">${num(r.children)}</td><td class="num">${compactINR(r.amount)}</td><td>${bar(r.amount, max, r.d.name)}</td></tr>`).join(""))}</tbody>
        </table></div>`) : raw('<p class="muted">No children match this rule.</p>')}`;
      out.querySelector("#pledge-btn").addEventListener("click", async (ev) => {
        ev.target.disabled = true;
        try {
          const c = await api.createCampaign(readRequest(f));
          out.querySelector("#pledge-msg").innerHTML = html`<div class="alert ok">Campaign <strong>${c.id}</strong> pledged: ${compactINR(c.totalCost)} for ${compactNum(c.fundedChildren)} children. Next: <a href="#/ledger">disburse it on the ledger</a>.</div>`;
        } catch (e) { out.querySelector("#pledge-msg").innerHTML = errorBox(e); ev.target.disabled = false; }
      });
    } catch (e) { if (my === seq) out.innerHTML = errorBox(e); }
  };
  f.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(run, 150); });
  el.querySelectorAll("[data-preset]").forEach(b => b.addEventListener("click", () => {
    const v = PRESETS[b.dataset.preset].v;
    for (const [k, val] of Object.entries(v)) {
      if (k === "aspirationalOnly") f.aspirationalOnly.checked = val; else f[k].value = val;
    }
    f.querySelectorAll('input[name="state"]').forEach(i => (i.checked = false));
    run();
  }));
  run();
}

const statusPill = (s) => raw(`<span class="pill ${s === "DISBURSED" ? "ok" : s === "PARTIALLY_DISBURSED" ? "warn" : ""}">${s.replace("_", " ").toLowerCase()}</span>`);
const lastKeys = new Map();

export async function ledger(el) {
  setTitle("Ledger");
  el.innerHTML = html`
    <div class="eyebrow">Ledger</div>
    <h1>Disbursement, ledger and reconciliation</h1>
    <p class="lede">Each campaign is sent to a mock record-keeping agency as one batch per cohort. Every confirmed batch becomes a balanced pair of ledger lines. Requests carry an idempotency key, so a network retry can never pay twice. The mock agency rejects some batches on the first try to show recovery.</p>
    <div id="lg"><p class="loading">Loading…</p></div>`;
  const root = el.querySelector("#lg");
  let msg = "";
  const render = async () => {
    const [campaigns, recon, entries] = await Promise.all([api.listCampaigns(), api.getReconciliation(), api.getLedger()]);
    if (!campaigns.length) {
      root.innerHTML = html`<div class="alert info">No campaigns yet. <a href="#/sponsor">Pledge one in the sponsor console</a>, then come back here to disburse it.</div>`;
      return;
    }
    root.innerHTML = html`
      ${raw(msg)}
      <h2>Campaigns</h2>
      <div class="table-wrap"><table>
        <thead><tr><th>ID</th><th>Sponsor</th><th class="num">Children</th><th class="num">Amount</th><th>Status</th><th></th></tr></thead>
        <tbody>${raw(campaigns.map(c => html`<tr>
          <td class="mono">${c.id}</td><td>${c.request.sponsorName}</td><td class="num">${compactNum(c.fundedChildren)}</td><td class="num">${compactINR(c.totalCost)}</td><td>${statusPill(c.status)}</td>
          <td style="white-space:nowrap">
            ${c.status !== "DISBURSED" ? raw(html`<button class="btn small" data-act="send" data-id="${c.id}">${c.status === "PLEDGED" ? "Disburse" : "Retry failed batches"}</button>`) : ""}
            ${lastKeys.has(c.id) ? raw(html`<button class="btn secondary small" data-act="replay" data-id="${c.id}" title="Re-send the exact same request, as a flaky network would">Simulate network retry</button>`) : ""}
          </td></tr>`).join(""))}</tbody>
      </table></div>

      <h2>Reconciliation</h2>
      <div class="grid cols-4">
        <div class="card stat"><div class="label">Ledger credits</div><div class="value">${compactINR(recon.ledgerCreditTotal)}</div></div>
        <div class="card stat"><div class="label">Agency confirmed</div><div class="value">${compactINR(recon.agencyConfirmedTotal)}</div></div>
        <div class="card stat"><div class="label">Ledger vs agency</div><div class="value">${raw(recon.balanced ? '<span class="pill ok">matched</span>' : '<span class="pill bad">break</span>')}</div></div>
        <div class="card stat"><div class="label">Debits = credits</div><div class="value">${raw(recon.debitCreditBalanced ? '<span class="pill ok">balanced</span>' : '<span class="pill bad">unbalanced</span>')}</div></div>
      </div>
      ${recon.rejectedBatches.length ? raw(html`<div class="alert error"><strong>${recon.rejectedBatches.length} batch(es) rejected by the agency</strong>, not credited and awaiting retry:<ul class="small">${raw(recon.rejectedBatches.slice(0, 8).map(b => html`<li><span class="mono">${b.batchId}</span>: ${b.reason}</li>`).join(""))}</ul>${recon.rejectedBatches.length > 8 ? `…and ${recon.rejectedBatches.length - 8} more` : ""}</div>`) : ""}

      <h2>Ledger lines <span class="muted small">(latest 40 of ${num(entries.length)})</span></h2>
      <div class="table-wrap"><table>
        <thead><tr><th>Txn</th><th>Account</th><th>Dir</th><th class="num">Amount</th><th>Batch</th></tr></thead>
        <tbody>${raw(entries.slice(0, 40).map(e => html`<tr><td class="mono small">${e.txnId}</td><td class="mono small">${e.account}</td><td>${e.direction}</td><td class="num">${rupees(e.amount)}</td><td class="mono small">${e.batchId}</td></tr>`).join(""))}</tbody>
      </table></div>`;
    root.querySelectorAll("[data-act]").forEach(b => b.addEventListener("click", async () => {
      const id = b.dataset.id;
      b.disabled = true;
      try {
        const key = b.dataset.act === "replay" ? lastKeys.get(id) : newKey();
        const r = await api.disburse(id, key);
        lastKeys.set(id, key);
        msg = r.replayed
          ? html`<div class="alert ok"><strong>Duplicate request detected.</strong> Key <code>${key.slice(0, 8)}…</code> was already processed, so the original result was returned and nothing was credited again.</div>`
          : html`<div class="alert ${r.batchesRejected ? "error" : "ok"}">Sent ${r.batchesSent} batches: ${r.batchesConfirmed} confirmed (${compactINR(r.amountConfirmed)}), ${r.batchesRejected} rejected${r.batchesSkippedAlreadyConfirmed ? `, ${r.batchesSkippedAlreadyConfirmed} skipped as already confirmed` : ""}.</div>`;
      } catch (e) { msg = errorBox(e); }
      render();
    }));
  };
  render().catch(e => (root.innerHTML = errorBox(e)));
}

export async function dashboard(el) {
  setTitle("Transparency");
  el.innerHTML = html`<div class="eyebrow">Transparency</div><h1>Where the money went</h1>
    <p class="lede">Public totals by district. The unclaimed column matters most: money sitting in a dormant account is a clear target for outreach.</p><div id="db"><p class="loading">Loading…</p></div>`;
  const root = el.querySelector("#db");
  try {
    const d = await api.getDashboard();
    if (!d.campaigns) { root.innerHTML = html`<div class="alert info">Nothing disbursed yet. <a href="#/sponsor">Pledge a campaign</a> and <a href="#/ledger">disburse it</a> to populate this page.</div>`; return; }
    const max = Math.max(...d.byDistrict.map(x => x.childrenFunded), 0);
    const pct = d.childrenFunded ? (d.childrenClaimed / d.childrenFunded) * 100 : 0;
    root.innerHTML = html`
      <div class="grid cols-4">
        <div class="card stat"><div class="label">Pledged</div><div class="value">${compactINR(d.pledged)}</div><div class="sub">${d.campaigns} campaign(s)</div></div>
        <div class="card stat"><div class="label">Disbursed</div><div class="value">${compactINR(d.disbursed)}</div></div>
        <div class="card stat"><div class="label">Children funded</div><div class="value">${compactNum(d.childrenFunded)}</div></div>
        <div class="card stat"><div class="label">Accounts claimed</div><div class="value">${pct.toFixed(1)}%</div><div class="sub">${compactNum(d.childrenFunded - d.childrenClaimed)} still unclaimed</div></div>
      </div>
      <h2>By district</h2>
      ${d.byDistrict.length ? raw(html`<div class="table-wrap"><table>
        <thead><tr><th>District</th><th class="num">Funded</th><th class="num">Claimed</th><th class="num">Unclaimed</th><th class="num">Disbursed</th><th style="width:20%">Funded / claimed</th></tr></thead>
        <tbody>${raw(d.byDistrict.map(x => html`<tr><td>${x.name}, ${x.state} ${x.aspirational ? raw('<span class="pill asp">Aspirational</span>') : ""}</td>
          <td class="num">${num(x.childrenFunded)}</td><td class="num">${num(x.childrenClaimed)}</td><td class="num">${num(x.childrenFunded - x.childrenClaimed)}</td><td class="num">${compactINR(x.disbursed)}</td>
          <td>${bar(x.childrenFunded, max, "funded")}<div class="bar claim" style="margin-top:3px"><span style="width:${max ? ((x.childrenClaimed / max) * 100).toFixed(2) : 0}%"></span></div></td></tr>`).join(""))}</tbody>
      </table></div>`) : raw('<p class="muted">Campaigns are pledged but no batch has been confirmed yet.</p>')}
      <p class="small muted">Claim rates are synthetic. Pledged includes amounts not yet disbursed.</p>`;
  } catch (e) { root.innerHTML = errorBox(e); }
}

export async function claim(el, params) {
  setTitle("Claim");
  el.innerHTML = html`
    <div class="eyebrow">Claim</div>
    <h1>Look up a child's account</h1>
    <p class="lede">In a real system, a guardian would sign in with an official identity service. Here, every child has a made-up sandbox ID. <strong>Never type a real Aadhaar, PAN or birth certificate number.</strong></p>
    <form id="lf" class="card">
      <label for="simId">Sandbox child ID <span class="hint">format SIM-BR-ARAR-2019-000123</span></label>
      <div style="display:flex;gap:.5rem;flex-wrap:wrap"><input id="simId" name="simId" autocomplete="off" spellcheck="false" style="flex:1;min-width:240px;font-family:var(--mono)"><button class="btn" type="submit">Look up</button></div>
      <p class="small muted" style="margin:.6rem 0 0">Try one: <span id="samples">…</span></p>
    </form>
    <div id="acct" aria-live="polite"></div>`;
  const f = el.querySelector("#lf"), out = el.querySelector("#acct");
  const show = async (id, doClaim) => {
    try {
      if (/^\d{12}$/.test(id.replace(/\s/g, "")) || /^[A-Z]{5}\d{4}[A-Z]$/i.test(id)) throw new Error("That looks like a real Aadhaar or PAN. This sandbox never accepts real identity numbers.");
      const a = doClaim ? await api.claimChild(id) : await api.getChild(id);
      out.innerHTML = html`<div class="card" style="margin-top:1rem">
        <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:.5rem;align-items:center">
          <h3 class="mono" style="margin:0">${a.simId}</h3>${raw(a.status === "CLAIMED" ? '<span class="pill ok">claimed</span>' : '<span class="pill warn">dormant, not yet claimed</span>')}
        </div>
        <p class="muted small">${a.districtName} · born ${a.birthYear}</p>
        <div class="stat"><div class="label">Balance from gifts</div><div class="value">${rupees(a.balance)}</div></div>
        ${a.gifts.length ? raw(html`<ul>${raw(a.gifts.map(g => html`<li>${rupees(g.amount)} from <strong>${g.sponsorName}</strong> <span class="muted mono small">${g.campaignId}</span></li>`).join(""))}</ul>`) : raw('<p class="muted">No gifts yet. Pledge and disburse a campaign that covers this district and birth year.</p>')}
        ${a.status === "DORMANT" ? raw('<button class="btn" id="claim-btn">Claim as guardian (simulated)</button>') : ""}
      </div>`;
      out.querySelector("#claim-btn")?.addEventListener("click", () => show(a.simId, true));
      if (location.hash !== `#/claim/${a.simId}`) history.replaceState(null, "", `#/claim/${a.simId}`);
    } catch (e) { out.innerHTML = errorBox(e); }
  };
  f.addEventListener("submit", (ev) => { ev.preventDefault(); show(f.simId.value.trim(), false); });
  api.sampleChildren().then(ids => {
    el.querySelector("#samples").innerHTML = raw(ids.map(id => html`<button type="button" class="linklike mono" data-id="${id}">${id}</button>`).join(" · ")).s;
    el.querySelectorAll("[data-id]").forEach(b => b.addEventListener("click", () => { f.simId.value = b.dataset.id; show(b.dataset.id, false); }));
  });
  if (params[0]) { f.simId.value = params[0]; show(params[0], false); }
}

export async function pledge(el) {
  setTitle("Pledge");
  el.innerHTML = html`
    <div class="eyebrow">Pledge</div>
    <h1>“I would fund this if the rules allowed it”</h1>
    <p class="lede">A non-binding signal of intent. Enough of these is evidence that sponsor funding would be used if the rules permitted it. No money is collected.</p>
    <div class="alert info small">In this sandbox, pledges are saved only in your own browser. A production version would need consent, verification and a privacy policy before storing anything.</div>
    <form id="pf" class="card">
      <div class="row">
        <div><label for="pname">Name or organisation</label><input id="pname" name="name" maxlength="80" required></div>
        <div><label for="pkind">Type</label><select id="pkind" name="kind"><option value="INDIVIDUAL">Individual</option><option value="COMPANY_CSR">Company (CSR)</option><option value="FOUNDATION">Foundation</option></select></div>
        <div><label for="pamt">Per child <span class="hint">₹</span></label><input id="pamt" name="amountPerChild" type="number" min="1" value="250" required></div>
      </div>
      <div style="margin-top:.9rem"><label for="pnote">Who would you want to reach? <span class="hint">optional, 280 characters</span></label><textarea id="pnote" name="targetNote" maxlength="280" rows="2" placeholder="e.g. children born 2020–2024 in Odisha's Aspirational Districts"></textarea></div>
      <div class="cta-row"><button class="btn" type="submit">Record intent</button><button class="btn secondary" type="button" id="export">Export as JSON</button></div>
    </form>
    <div id="pmsg"></div><div id="plist"></div>`;
  const f = el.querySelector("#pf");
  const list = async () => {
    const ps = await api.listPledges();
    el.querySelector("#plist").innerHTML = ps.length ? html`<h2>Recorded intents</h2><div class="table-wrap"><table><thead><tr><th>Name</th><th>Type</th><th class="num">Per child</th><th>Target</th></tr></thead>
      <tbody>${raw(ps.map(p => html`<tr><td>${p.name}</td><td>${p.kind.replace("_", " ").toLowerCase()}</td><td class="num">${rupees(p.amountPerChild)}</td><td class="small">${p.targetNote}</td></tr>`).join(""))}</tbody></table></div>` : "";
    return ps;
  };
  f.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    try {
      const p = await api.createPledge({ name: f.name.value, kind: f.kind.value, amountPerChild: Math.round(Number(f.amountPerChild.value)), targetNote: f.targetNote.value });
      el.querySelector("#pmsg").innerHTML = html`<div class="alert ok">Recorded ${p.id}. Thank you.</div>`;
      f.reset();
      list();
    } catch (e) { el.querySelector("#pmsg").innerHTML = errorBox(e); }
  });
  el.querySelector("#export").addEventListener("click", async () => {
    const ps = await api.listPledges();
    const url = URL.createObjectURL(new Blob([JSON.stringify(ps, null, 2)], { type: "application/json" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "pledges.json" });
    a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  list();
}
