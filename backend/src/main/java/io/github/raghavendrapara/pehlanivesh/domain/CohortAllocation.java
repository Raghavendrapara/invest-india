package io.github.raghavendrapara.pehlanivesh.domain;

/** Money for one cohort (district x birth year). Funds serials 1..children. */
public record CohortAllocation(String districtCode, int birthYear, long children, long amount) {
    public String batchId(String campaignId) {
        return campaignId + ":" + districtCode + ":" + birthYear;
    }
}
