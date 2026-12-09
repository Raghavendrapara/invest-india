// Chooses the in-browser mock or the HTTP backend. Both follow docs/api/openapi.yaml.
import { CONFIG } from "../config.js";
import { mock } from "./mock.js";

async function http(method, path, body, headers = {}) {
  const res = await fetch(CONFIG.apiBase + path, {
    method,
    headers: { "Content-Type": "application/json", ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) { const e = new Error(data?.message || `HTTP ${res.status}`); e.status = res.status; throw e; }
  return data;
}

const remote = {
  getDistricts: () => http("GET", "/districts"),
  quoteCampaign: (r) => http("POST", "/campaigns/quote", r),
  listCampaigns: () => http("GET", "/campaigns"),
  createCampaign: (r) => http("POST", "/campaigns", r),
  disburse: (id, key) => http("POST", `/campaigns/${encodeURIComponent(id)}/disburse`, undefined, { "Idempotency-Key": key }),
  getLedger: (campaignId) => http("GET", "/ledger" + (campaignId ? `?campaignId=${encodeURIComponent(campaignId)}` : "")),
  getReconciliation: () => http("GET", "/reconciliation"),
  getDashboard: () => http("GET", "/dashboard"),
  sampleChildren: () => http("GET", "/children/sample"),
  getChild: (id) => http("GET", `/children/${encodeURIComponent(id)}`),
  claimChild: (id) => http("POST", `/children/${encodeURIComponent(id)}/claim`),
  listPledges: () => http("GET", "/pledges"),
  createPledge: (p) => http("POST", "/pledges", p),
  reset: () => http("POST", "/admin/reset"),
};

export const api = CONFIG.apiBase ? remote : mock;
export const usingMock = !CONFIG.apiBase;
