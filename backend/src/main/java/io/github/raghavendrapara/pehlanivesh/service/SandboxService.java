package io.github.raghavendrapara.pehlanivesh.service;

import io.github.raghavendrapara.pehlanivesh.domain.AgencyGateway;
import io.github.raghavendrapara.pehlanivesh.domain.CampaignRequest;
import io.github.raghavendrapara.pehlanivesh.domain.CohortAllocation;
import io.github.raghavendrapara.pehlanivesh.domain.District;
import io.github.raghavendrapara.pehlanivesh.domain.Hashing;
import io.github.raghavendrapara.pehlanivesh.domain.Quote;
import io.github.raghavendrapara.pehlanivesh.domain.QuoteEngine;
import io.github.raghavendrapara.pehlanivesh.domain.SimId;
import io.github.raghavendrapara.pehlanivesh.domain.ValidationException;
import io.github.raghavendrapara.pehlanivesh.service.Models.Campaign;
import io.github.raghavendrapara.pehlanivesh.service.Models.ChildAccount;
import io.github.raghavendrapara.pehlanivesh.service.Models.Dashboard;
import io.github.raghavendrapara.pehlanivesh.service.Models.DisbursementResult;
import io.github.raghavendrapara.pehlanivesh.service.Models.DistrictTotals;
import io.github.raghavendrapara.pehlanivesh.service.Models.Gift;
import io.github.raghavendrapara.pehlanivesh.service.Models.LedgerEntry;
import io.github.raghavendrapara.pehlanivesh.service.Models.Pledge;
import io.github.raghavendrapara.pehlanivesh.service.Models.ReconciliationReport;
import io.github.raghavendrapara.pehlanivesh.service.Models.RejectedBatch;
import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.stereotype.Service;

/**
 * In-memory implementation of the sandbox API. Behaviour mirrors frontend/js/api/mock.js.
 *
 * <p>Concurrency: every mutating method is synchronized. That is enough for a single-node
 * sandbox. Production would move idempotency keys and batch status into a database with
 * unique constraints (see docs/architecture.md).
 */
@Service
public class SandboxService {
    private static final Set<String> PLEDGE_KINDS = Set.of("INDIVIDUAL", "COMPANY_CSR", "FOUNDATION");

    private final DistrictRepository districts;
    private final AgencyGateway agency;
    private final Clock clock;

    private long seq;
    private final List<Campaign> campaigns = new ArrayList<>();
    private final List<LedgerEntry> ledger = new ArrayList<>();
    private final Map<String, BatchRecord> batches = new LinkedHashMap<>();
    private final Map<String, DisbursementResult> idempotency = new HashMap<>();
    private final Set<String> claims = new LinkedHashSet<>();
    private final List<Pledge> pledges = new ArrayList<>();

    private static final class BatchRecord {
        int attempts;
        String status = "NEW";
        String reason;
        long amount;
    }

    public SandboxService(DistrictRepository districts, AgencyGateway agency, Clock clock) {
        this.districts = districts;
        this.agency = agency;
        this.clock = clock;
    }

    private String nextId(String prefix) {
        return "%s-%05d".formatted(prefix, ++seq);
    }

    private Instant now() {
        return Instant.now(clock);
    }

    public List<District> districts() {
        return districts.all();
    }

    public Quote quote(CampaignRequest r) {
        return QuoteEngine.quote(districts.all(), r);
    }

    public synchronized List<Campaign> listCampaigns() {
        return campaigns.reversed();
    }

    public synchronized Campaign createCampaign(CampaignRequest r) {
        Quote q = quote(r);
        if (q.fundedChildren() == 0) throw new ValidationException("This targeting rule reaches no children");
        Campaign c = new Campaign(nextId("CMP"), r, "PLEDGED", now(), q.eligibleChildren(), q.fundedChildren(),
                q.totalCost(), q.districtsCovered(), q.allocations());
        campaigns.add(c);
        return c;
    }

    public synchronized DisbursementResult disburse(String campaignId, String idempotencyKey) {
        if (idempotencyKey == null || idempotencyKey.isBlank()) throw new ValidationException("Idempotency-Key header is required");
        DisbursementResult prior = idempotency.get(idempotencyKey);
        if (prior != null) return prior.asReplay();
        int idx = indexOfCampaign(campaignId);
        Campaign c = campaigns.get(idx);

        int sent = 0, confirmed = 0, rejected = 0, skipped = 0;
        long amountConfirmed = 0;
        for (CohortAllocation a : c.allocations()) {
            String batchId = a.batchId(c.id());
            BatchRecord rec = batches.computeIfAbsent(batchId, k -> new BatchRecord());
            if ("CONFIRMED".equals(rec.status)) { skipped++; continue; }
            rec.attempts++;
            sent++;
            AgencyGateway.Result res = agency.submit(batchId, a.amount(), rec.attempts);
            if (!res.confirmed()) {
                rec.status = "REJECTED";
                rec.reason = res.reason();
                rejected++;
                continue;
            }
            rec.status = "CONFIRMED";
            rec.reason = null;
            rec.amount = a.amount();
            String txnId = nextId("TXN");
            Instant at = now();
            ledger.add(new LedgerEntry(nextId("LE"), txnId, c.id(), batchId, "SPONSOR:" + c.id(), "DEBIT", a.amount(), at));
            ledger.add(new LedgerEntry(nextId("LE"), txnId, c.id(), batchId,
                    "COHORT:" + a.districtCode() + ":" + a.birthYear(), "CREDIT", a.amount(), at));
            confirmed++;
            amountConfirmed += a.amount();
        }
        campaigns.set(idx, c.withStatus(statusOf(c)));
        DisbursementResult r = new DisbursementResult(c.id(), idempotencyKey, false, sent, confirmed, rejected, skipped, amountConfirmed);
        idempotency.put(idempotencyKey, r);
        return r;
    }

    private String statusOf(Campaign c) {
        boolean all = true, any = false;
        for (CohortAllocation a : c.allocations()) {
            boolean ok = isConfirmed(a.batchId(c.id()));
            all &= ok;
            any |= ok;
        }
        return all ? "DISBURSED" : any ? "PARTIALLY_DISBURSED" : "PLEDGED";
    }

    private boolean isConfirmed(String batchId) {
        BatchRecord b = batches.get(batchId);
        return b != null && "CONFIRMED".equals(b.status);
    }

    private int indexOfCampaign(String id) {
        for (int i = 0; i < campaigns.size(); i++) if (campaigns.get(i).id().equals(id)) return i;
        throw new NotFoundException("Campaign not found");
    }

    public synchronized List<LedgerEntry> ledger(String campaignId) {
        return ledger.stream().filter(e -> campaignId == null || e.campaignId().equals(campaignId)).toList().reversed();
    }

    public synchronized ReconciliationReport reconciliation() {
        long credits = 0, debits = 0;
        for (LedgerEntry e : ledger) {
            if ("CREDIT".equals(e.direction())) credits += e.amount(); else debits += e.amount();
        }
        long agencyTotal = 0;
        List<RejectedBatch> rejected = new ArrayList<>();
        for (var en : batches.entrySet()) {
            if ("CONFIRMED".equals(en.getValue().status)) agencyTotal += en.getValue().amount;
            else if ("REJECTED".equals(en.getValue().status)) rejected.add(new RejectedBatch(en.getKey(), en.getValue().reason));
        }
        return new ReconciliationReport(credits, agencyTotal, credits == agencyTotal, credits == debits, rejected);
    }

    public synchronized Dashboard dashboard() {
        Map<String, District> byCode = districts.byCode();
        record Acc(Map<Integer, Long> cohorts, long[] disbursed) {}
        Map<String, Acc> per = new LinkedHashMap<>();
        long pledged = 0;
        for (Campaign c : campaigns) {
            pledged += c.totalCost();
            for (CohortAllocation a : c.allocations()) {
                if (!isConfirmed(a.batchId(c.id()))) continue;
                Acc acc = per.computeIfAbsent(a.districtCode(), k -> new Acc(new HashMap<>(), new long[1]));
                acc.disbursed()[0] += a.amount();
                acc.cohorts().merge(a.birthYear(), a.children(), Math::max);
            }
        }
        Map<String, Long> manual = new HashMap<>();
        for (String id : claims) {
            String[] p = id.split("-");
            String code = p[1] + "-" + p[2];
            District d = byCode.get(code);
            if (d != null && !SimId.baselineClaimed(id, d.baselineClaimRate())) manual.merge(code, 1L, Long::sum);
        }
        List<DistrictTotals> rows = new ArrayList<>();
        for (var en : per.entrySet()) {
            District d = byCode.get(en.getKey());
            long funded = en.getValue().cohorts().values().stream().mapToLong(Long::longValue).sum();
            long claimed = Math.min(funded, Math.round(funded * d.baselineClaimRate()) + manual.getOrDefault(d.code(), 0L));
            rows.add(new DistrictTotals(d.code(), d.name(), d.state(), d.aspirational(), funded, claimed, en.getValue().disbursed()[0]));
        }
        rows.sort(Comparator.comparingLong(DistrictTotals::disbursed).reversed());
        return new Dashboard(pledged,
                rows.stream().mapToLong(DistrictTotals::disbursed).sum(),
                rows.stream().mapToLong(DistrictTotals::childrenFunded).sum(),
                rows.stream().mapToLong(DistrictTotals::childrenClaimed).sum(),
                campaigns.size(), rows);
    }

    public synchronized List<String> sampleChildren() {
        List<String> out = new ArrayList<>();
        outer:
        for (Campaign c : campaigns.reversed()) {
            for (CohortAllocation a : c.allocations()) {
                if (isConfirmed(a.batchId(c.id()))) {
                    out.add(SimId.format(a.districtCode(), a.birthYear(), 1 + Hashing.fnv1a(c.id() + a.districtCode()) % a.children()));
                }
                if (out.size() >= 3) break outer;
            }
        }
        for (District d : districts.all().subList(0, 6 - out.size())) {
            out.add(SimId.format(d.code(), 2019, 1 + Hashing.fnv1a(d.code()) % d.cohortSize(2019)));
        }
        return out;
    }

    public synchronized ChildAccount child(String raw) {
        SimId id = SimId.parse(raw, districts.byCode())
                .orElseThrow(() -> new NotFoundException("Not a valid sandbox ID. Format: SIM-BR-ARAR-2019-000123"));
        return view(id);
    }

    public synchronized ChildAccount claim(String raw) {
        SimId id = SimId.parse(raw, districts.byCode()).orElseThrow(() -> new NotFoundException("Not a valid sandbox ID"));
        claims.add(id.value());
        return view(id);
    }

    private ChildAccount view(SimId id) {
        List<Gift> gifts = new ArrayList<>();
        for (Campaign c : campaigns) {
            for (CohortAllocation a : c.allocations()) {
                if (a.districtCode().equals(id.district().code()) && a.birthYear() == id.birthYear()
                        && id.serial() <= a.children() && isConfirmed(a.batchId(c.id()))) {
                    gifts.add(new Gift(c.id(), c.request().sponsorName(), c.request().amountPerChild()));
                }
            }
        }
        boolean claimed = claims.contains(id.value()) || SimId.baselineClaimed(id.value(), id.district().baselineClaimRate());
        District d = id.district();
        return new ChildAccount(id.value(), d.code(), d.name() + ", " + d.state(), id.birthYear(),
                claimed ? "CLAIMED" : "DORMANT", gifts, gifts.stream().mapToLong(Gift::amount).sum());
    }

    public synchronized List<Pledge> pledges() {
        return pledges.reversed();
    }

    public synchronized Pledge createPledge(Pledge body) {
        if (body.name() == null || body.name().isBlank()) throw new ValidationException("Name is required");
        if (!PLEDGE_KINDS.contains(body.kind())) throw new ValidationException("Invalid kind");
        if (body.amountPerChild() == null || body.amountPerChild() < 1) throw new ValidationException("Amount per child must be ≥ ₹1");
        String note = body.targetNote() == null ? "" : body.targetNote();
        Pledge p = new Pledge(nextId("PLG"), body.name().trim(), body.kind(), body.amountPerChild(),
                note.length() > 280 ? note.substring(0, 280) : note, now());
        pledges.add(p);
        return p;
    }

    public synchronized void reset() {
        seq = 0;
        campaigns.clear();
        ledger.clear();
        batches.clear();
        idempotency.clear();
        claims.clear();
        pledges.clear();
    }
}
