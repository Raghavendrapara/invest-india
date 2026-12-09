// Generates backend/src/test/resources/parity/quotes.json from the JS mock's core logic.
// QuoteEngineParityTest asserts the Java engine produces identical output.
// Run from repo root: node scripts/make_parity_fixture.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { quote, fnv1a, baselineClaimed } from "../frontend/js/api/core.js";

const districts = JSON.parse(readFileSync("frontend/data/districts.json", "utf8")).districts;
const base = { sponsorName: "Parity", aspirationalOnly: false, maxDevelopmentIndex: null, states: [], budgetCap: null };
const requests = [
  { ...base, amountPerChild: 250, birthYearFrom: 2016, birthYearTo: 2024, aspirationalOnly: true },
  { ...base, amountPerChild: 1000, birthYearFrom: 2025, birthYearTo: 2025 },
  { ...base, amountPerChild: 500, birthYearFrom: 2009, birthYearTo: 2025, budgetCap: 500000000 },
  { ...base, amountPerChild: 777, birthYearFrom: 2000, birthYearTo: 2012, maxDevelopmentIndex: 30, states: ["Odisha", "Bihar"] },
  { ...base, amountPerChild: 3, birthYearFrom: 2018, birthYearTo: 2030, budgetCap: 1000001 },
];
const strings = ["", "a", "SIM-BR-ARAR-2019-000123", "CMP-00001:OD-KALA:2016", "पहला निवेश"];
const fixture = {
  quotes: requests.map(r => ({ request: r, expected: quote(districts, r) })),
  hashes: strings.map(s => ({ input: s, fnv1a: fnv1a(s) })),
  claims: ["SIM-BR-ARAR-2019-000123", "SIM-OD-KALA-2016-022269", "SIM-HR-GURU-2020-000001"].map(id => ({ simId: id, rate: 0.37, claimed: baselineClaimed(id, 0.37) })),
};
writeFileSync("backend/src/test/resources/parity/quotes.json", JSON.stringify(fixture, null, 1));
console.log(fixture.quotes.map(q => [q.expected.fundedChildren, q.expected.totalCost, q.expected.allocations.length]));
