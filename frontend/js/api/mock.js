// In-browser implementation of docs/api/openapi.yaml.
// State lives in localStorage (falls back to memory). Replace with the Spring
// backend by setting API_BASE in js/config.js.
import {
  quote, parseSimId, formatSimId, baselineClaimed, agencyRejects, batchIdOf, fnv1a, ValidationError,
} from "./core.js";

const KEY = "pehla-nivesh-sandbox-v1";
let memory = null;

function emptyState() {
  return { seq: 0, campaigns: [], ledger: [], agency: {}, idempotency: {}, claims: [], pledges: [] };
}
function load() {
  if (memory) return memory;
  try {
    const raw = localStorage.getItem(KEY);
    memory = raw ? JSON.parse(raw) : emptyState();
  } catch { memory = emptyState(); }
  return memory;
}
function save(s) {
  memory = s;
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage unavailable: keep in memory */ }
}
const nextId = (s, prefix) => `${prefix}-${String(++s.seq).padStart(5, "0")}`;
const now = () => new Date().toISOString();
const delay = (ms = 120) => new Promise(r => setTimeout(r, ms));

let districtsCache = null;
async function districts() {
  if (!districtsCache) {
    const res = await fetch(new URL("../../data/districts.json", import.meta.url));
    districtsCache = (await res.json()).districts;
  }
  return districtsCache;
}
async function byCode() { return new Map((await districts()).map(d => [d.code, d])); }

class ApiError extends Error { constructor(status, msg) { super(msg); this.status = status; } }
function wrap(e) { if (e instanceof ValidationError) throw new ApiError(400, e.message); throw e; }

export const mock = {
  async getDistricts() { await delay(); return districts(); },

  async quoteCampaign(req) {
    await delay();
    try { return quote(await districts(), req); } catch (e) { wrap(e); }
  },

  async listCampaigns() { await delay(); return [...load().campaigns].reverse(); },

  async createCampaign(req) {
    await delay();
    let q;
    try { q = quote(await districts(), req); } catch (e) { wrap(e); }
    if (q.fundedChildren === 0) throw new ApiError(400, "This targeting rule reaches no children");
    const s = load();
    const c = { id: nextId(s, "CMP"), request: req, status: "PLEDGED", createdAt: now(), ...q };
    s.campaigns.push(c);
    save(s);
    return c;
  },

  async disburse(campaignId, idempotencyKey) {
    await delay(300);
    if (!idempotencyKey) throw new ApiError(400, "Idempotency-Key header is required");
    const s = load();
    const prior = s.idempotency[idempotencyKey];
    if (prior) return { ...prior, replayed: true };
    const c = s.campaigns.find(x => x.id === campaignId);
    if (!c) throw new ApiError(404, "Campaign not found");

    const r = { campaignId, idempotencyKey, replayed: false, batchesSent: 0, batchesConfirmed: 0, batchesRejected: 0, batchesSkippedAlreadyConfirmed: 0, amountConfirmed: 0 };
    for (const a of c.allocations) {
      const batchId = batchIdOf(c.id, a);
      const rec = s.agency[batchId] || { attempts: 0, status: "NEW" };
      if (rec.status === "CONFIRMED") { r.batchesSkippedAlreadyConfirmed++; continue; }
      rec.attempts++;
      r.batchesSent++;
      if (agencyRejects(batchId, rec.attempts)) {
        rec.status = "REJECTED";
        rec.reason = "Cohort file checksum mismatch at agency (simulated)";
        r.batchesRejected++;
      } else {
        rec.status = "CONFIRMED";
        rec.amount = a.amount;
        rec.reason = undefined;
        const txnId = nextId(s, "TXN");
        s.ledger.push(
          { id: nextId(s, "LE"), txnId, campaignId, batchId, account: `SPONSOR:${campaignId}`, direction: "DEBIT", amount: a.amount, at: now() },
          { id: nextId(s, "LE"), txnId, campaignId, batchId, account: `COHORT:${a.districtCode}:${a.birthYear}`, direction: "CREDIT", amount: a.amount, at: now() },
        );
        r.batchesConfirmed++;
        r.amountConfirmed += a.amount;
      }
      s.agency[batchId] = rec;
    }
    const allDone = c.allocations.every(a => s.agency[batchIdOf(c.id, a)]?.status === "CONFIRMED");
    const anyDone = c.allocations.some(a => s.agency[batchIdOf(c.id, a)]?.status === "CONFIRMED");
    c.status = allDone ? "DISBURSED" : anyDone ? "PARTIALLY_DISBURSED" : "PLEDGED";
    s.idempotency[idempotencyKey] = r;
    save(s);
    return r;
  },

  async getLedger(campaignId) {
    await delay();
    const l = load().ledger;
    return (campaignId ? l.filter(e => e.campaignId === campaignId) : l).slice().reverse();
  },

  async getReconciliation() {
    await delay();
    const s = load();
    const credits = s.ledger.filter(e => e.direction === "CREDIT").reduce((t, e) => t + e.amount, 0);
    const debits = s.ledger.filter(e => e.direction === "DEBIT").reduce((t, e) => t + e.amount, 0);
    const agencyTotal = Object.values(s.agency).filter(b => b.status === "CONFIRMED").reduce((t, b) => t + b.amount, 0);
    const rejectedBatches = Object.entries(s.agency).filter(([, b]) => b.status === "REJECTED").map(([batchId, b]) => ({ batchId, reason: b.reason }));
    return { ledgerCreditTotal: credits, agencyConfirmedTotal: agencyTotal, balanced: credits === agencyTotal, debitCreditBalanced: credits === debits, rejectedBatches };
  },

  async getDashboard() {
    await delay();
    const s = load();
    const dmap = await byCode();
    const per = new Map();
    let pledged = 0;
    for (const c of s.campaigns) {
      pledged += c.totalCost;
      for (const a of c.allocations) {
        if (s.agency[batchIdOf(c.id, a)]?.status !== "CONFIRMED") continue;
        const p = per.get(a.districtCode) || { childrenFunded: 0, disbursed: 0, cohorts: new Map() };
        p.disbursed += a.amount;
        // a child funded by two campaigns is still one child: track max funded serial per cohort
        p.cohorts.set(a.birthYear, Math.max(p.cohorts.get(a.birthYear) || 0, a.children));
        per.set(a.districtCode, p);
      }
    }
    const manual = new Map();
    for (const id of s.claims) {
      const k = id.split("-").slice(1, 3).join("-");
      const d = dmap.get(k);
      if (d && !baselineClaimed(id, d.baselineClaimRate)) manual.set(k, (manual.get(k) || 0) + 1);
    }
    const byDistrict = [...per.entries()].map(([code, p]) => {
      const d = dmap.get(code);
      const childrenFunded = [...p.cohorts.values()].reduce((t, n) => t + n, 0);
      const childrenClaimed = Math.min(childrenFunded, Math.round(childrenFunded * d.baselineClaimRate) + (manual.get(code) || 0));
      return { districtCode: code, name: d.name, state: d.state, aspirational: d.aspirational, childrenFunded, childrenClaimed, disbursed: p.disbursed };
    }).sort((a, b) => b.disbursed - a.disbursed);
    return {
      pledged,
      disbursed: byDistrict.reduce((t, d) => t + d.disbursed, 0),
      childrenFunded: byDistrict.reduce((t, d) => t + d.childrenFunded, 0),
      childrenClaimed: byDistrict.reduce((t, d) => t + d.childrenClaimed, 0),
      campaigns: s.campaigns.length,
      byDistrict,
    };
  },

  async sampleChildren() {
    await delay();
    const ds = await districts();
    const s = load();
    const out = [];
    // prefer IDs that actually received gifts, so the demo shows something
    for (const c of [...s.campaigns].reverse()) {
      for (const a of c.allocations) {
        if (s.agency[batchIdOf(c.id, a)]?.status === "CONFIRMED") out.push(formatSimId(a.districtCode, a.birthYear, 1 + (fnv1a(c.id + a.districtCode) % a.children)));
        if (out.length >= 3) break;
      }
      if (out.length >= 3) break;
    }
    for (const d of ds.slice(0, 6 - out.length)) out.push(formatSimId(d.code, 2019, 1 + (fnv1a(d.code) % d.childrenByBirthYear["2019"])));
    return out;
  },

  async getChild(simId) {
    await delay();
    const p = parseSimId(simId, await byCode());
    if (!p) throw new ApiError(404, "Not a valid sandbox ID. Format: SIM-BR-ARAR-2019-000123");
    return childView(load(), p);
  },

  async claimChild(simId) {
    await delay();
    const p = parseSimId(simId, await byCode());
    if (!p) throw new ApiError(404, "Not a valid sandbox ID");
    const s = load();
    if (!s.claims.includes(p.simId)) s.claims.push(p.simId);
    save(s);
    return childView(s, p);
  },

  async listPledges() { await delay(); return [...load().pledges].reverse(); },

  async createPledge(body) {
    await delay();
    if (!body.name?.trim()) throw new ApiError(400, "Name is required");
    if (!["INDIVIDUAL", "COMPANY_CSR", "FOUNDATION"].includes(body.kind)) throw new ApiError(400, "Invalid kind");
    if (!Number.isInteger(body.amountPerChild) || body.amountPerChild < 1) throw new ApiError(400, "Amount per child must be ≥ ₹1");
    const s = load();
    const p = { id: nextId(s, "PLG"), name: body.name.trim(), kind: body.kind, amountPerChild: body.amountPerChild, targetNote: (body.targetNote || "").slice(0, 280), createdAt: now() };
    s.pledges.push(p);
    save(s);
    return p;
  },

  /** Sandbox-only: wipe local state. */
  async reset() { save(emptyState()); },
};

function childView(s, p) {
  const gifts = [];
  for (const c of s.campaigns) {
    for (const a of c.allocations) {
      if (a.districtCode === p.district.code && a.birthYear === p.birthYear && p.serial <= a.children
          && s.agency[batchIdOf(c.id, a)]?.status === "CONFIRMED") {
        gifts.push({ campaignId: c.id, sponsorName: c.request.sponsorName, amount: c.request.amountPerChild });
      }
    }
  }
  const claimed = s.claims.includes(p.simId) || baselineClaimed(p.simId, p.district.baselineClaimRate);
  return {
    simId: p.simId, districtCode: p.district.code, districtName: `${p.district.name}, ${p.district.state}`,
    birthYear: p.birthYear, status: claimed ? "CLAIMED" : "DORMANT", gifts, balance: gifts.reduce((t, g) => t + g.amount, 0),
  };
}
