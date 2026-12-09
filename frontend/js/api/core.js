// Pure domain logic. Mirrors backend/src/main/java/.../domain exactly so the
// mock and the real backend give the same numbers for the same inputs.

export const MIN_YEAR = 2009;
export const MAX_YEAR = 2025;

/** FNV-1a 32-bit, unsigned. Same as Hashing.fnv1a in the backend. */
export function fnv1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export class ValidationError extends Error {}

export function validateRequest(r) {
  if (!r.sponsorName || !String(r.sponsorName).trim()) throw new ValidationError("Sponsor name is required");
  if (!Number.isInteger(r.amountPerChild) || r.amountPerChild < 1) throw new ValidationError("Amount per child must be a whole number of rupees ≥ 1");
  if (!Number.isInteger(r.birthYearFrom) || !Number.isInteger(r.birthYearTo)) throw new ValidationError("Birth years are required");
  if (r.birthYearFrom > r.birthYearTo) throw new ValidationError("'Born from' must not be after 'born to'");
  if (r.birthYearTo < MIN_YEAR || r.birthYearFrom > MAX_YEAR) throw new ValidationError(`Birth years must overlap ${MIN_YEAR}–${MAX_YEAR}`);
  if (r.budgetCap != null && (!Number.isInteger(r.budgetCap) || r.budgetCap < r.amountPerChild)) throw new ValidationError("Budget cap must cover at least one child");
}

/**
 * Targeting + allocation.
 * Districts are filtered, then ordered most-deprived first (developmentIndex asc,
 * code asc). Within a district, birth years ascending. With a budget cap, cohorts
 * are funded in that order until money runs out; the last cohort may be partial
 * (its first N serials are funded).
 */
export function quote(districts, r) {
  validateRequest(r);
  const from = Math.max(r.birthYearFrom, MIN_YEAR);
  const to = Math.min(r.birthYearTo, MAX_YEAR);
  const states = (r.states || []).filter(Boolean);
  const eligibleDistricts = districts
    .filter(d => !r.aspirationalOnly || d.aspirational)
    .filter(d => r.maxDevelopmentIndex == null || d.developmentIndex <= r.maxDevelopmentIndex)
    .filter(d => states.length === 0 || states.includes(d.state))
    .sort((a, b) => a.developmentIndex - b.developmentIndex || (a.code < b.code ? -1 : a.code > b.code ? 1 : 0));

  let remaining = r.budgetCap == null ? Infinity : r.budgetCap;
  let eligibleChildren = 0, fundedChildren = 0;
  const allocations = [];
  for (const d of eligibleDistricts) {
    for (let y = from; y <= to; y++) {
      const n = d.childrenByBirthYear[String(y)] || 0;
      eligibleChildren += n;
      const affordable = remaining === Infinity ? n : Math.floor(remaining / r.amountPerChild);
      const take = Math.min(n, affordable);
      if (take > 0) {
        const amount = take * r.amountPerChild;
        allocations.push({ districtCode: d.code, birthYear: y, children: take, amount });
        fundedChildren += take;
        if (remaining !== Infinity) remaining -= amount;
      }
    }
  }
  return {
    eligibleChildren,
    fundedChildren,
    totalCost: fundedChildren * r.amountPerChild,
    districtsCovered: new Set(allocations.map(a => a.districtCode)).size,
    allocations,
  };
}

const SIM_RE = /^SIM-([A-Z]{2}-[A-Z]{1,4})-(\d{4})-(\d{6})$/;

/** Parses SIM-<district>-<year>-<serial>. Returns null if not a valid sandbox ID. */
export function parseSimId(simId, districtsByCode) {
  const m = SIM_RE.exec(String(simId || "").trim().toUpperCase());
  if (!m) return null;
  const [, code, y, s] = m;
  const d = districtsByCode.get(code);
  if (!d) return null;
  const year = Number(y), serial = Number(s);
  const size = d.childrenByBirthYear[y] || 0;
  if (serial < 1 || serial > size) return null;
  return { simId: `SIM-${code}-${y}-${s}`, district: d, birthYear: year, serial };
}

export function formatSimId(code, year, serial) {
  return `SIM-${code}-${year}-${String(serial).padStart(6, "0")}`;
}

/** Deterministic: would this guardian have claimed without prompting? */
export function baselineClaimed(simId, rate) {
  return fnv1a(simId) % 1000 < Math.round(rate * 1000);
}

/** Mock record-keeping agency: rejects ~1 in 7 batches on their first attempt only. */
export function agencyRejects(batchId, attempt) {
  return attempt === 1 && fnv1a(batchId) % 7 === 0;
}

export const batchIdOf = (campaignId, a) => `${campaignId}:${a.districtCode}:${a.birthYear}`;
