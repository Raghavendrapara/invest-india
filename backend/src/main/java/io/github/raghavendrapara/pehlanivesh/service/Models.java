package io.github.raghavendrapara.pehlanivesh.service;

import io.github.raghavendrapara.pehlanivesh.domain.CampaignRequest;
import io.github.raghavendrapara.pehlanivesh.domain.CohortAllocation;
import java.time.Instant;
import java.util.List;

/** API response shapes. Field names follow docs/api/openapi.yaml. */
public final class Models {
    private Models() {}

    public record Campaign(String id, CampaignRequest request, String status, Instant createdAt,
                           long eligibleChildren, long fundedChildren, long totalCost, int districtsCovered,
                           List<CohortAllocation> allocations) {
        Campaign withStatus(String s) {
            return new Campaign(id, request, s, createdAt, eligibleChildren, fundedChildren, totalCost, districtsCovered, allocations);
        }
    }

    public record DisbursementResult(String campaignId, String idempotencyKey, boolean replayed, int batchesSent,
                                     int batchesConfirmed, int batchesRejected, int batchesSkippedAlreadyConfirmed,
                                     long amountConfirmed) {
        DisbursementResult asReplay() {
            return new DisbursementResult(campaignId, idempotencyKey, true, batchesSent, batchesConfirmed, batchesRejected,
                    batchesSkippedAlreadyConfirmed, amountConfirmed);
        }
    }

    public record LedgerEntry(String id, String txnId, String campaignId, String batchId, String account,
                              String direction, long amount, Instant at) {}

    public record RejectedBatch(String batchId, String reason) {}

    public record ReconciliationReport(long ledgerCreditTotal, long agencyConfirmedTotal, boolean balanced,
                                       boolean debitCreditBalanced, List<RejectedBatch> rejectedBatches) {}

    public record DistrictTotals(String districtCode, String name, String state, boolean aspirational,
                                 long childrenFunded, long childrenClaimed, long disbursed) {}

    public record Dashboard(long pledged, long disbursed, long childrenFunded, long childrenClaimed, int campaigns,
                            List<DistrictTotals> byDistrict) {}

    public record Gift(String campaignId, String sponsorName, long amount) {}

    public record ChildAccount(String simId, String districtCode, String districtName, int birthYear, String status,
                               List<Gift> gifts, long balance) {}

    public record Pledge(String id, String name, String kind, Integer amountPerChild, String targetNote, Instant createdAt) {}
}
