package io.github.raghavendrapara.pehlanivesh.domain;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Targeting and allocation. Must produce exactly what quote() in
 * frontend/js/api/core.js produces; QuoteEngineParityTest enforces this.
 *
 * <p>Districts are filtered, then ordered most-deprived first (developmentIndex asc,
 * code asc). Within a district, birth years ascending. With a budget cap, cohorts are
 * funded in that order until money runs out; the last cohort may be partial.
 */
public final class QuoteEngine {
    public static final int MIN_YEAR = 2009;
    public static final int MAX_YEAR = 2025;

    private QuoteEngine() {}

    public static void validate(CampaignRequest r) {
        if (r.sponsorName() == null || r.sponsorName().isBlank()) throw new ValidationException("Sponsor name is required");
        if (r.amountPerChild() == null || r.amountPerChild() < 1) throw new ValidationException("Amount per child must be a whole number of rupees ≥ 1");
        if (r.birthYearFrom() == null || r.birthYearTo() == null) throw new ValidationException("Birth years are required");
        if (r.birthYearFrom() > r.birthYearTo()) throw new ValidationException("'Born from' must not be after 'born to'");
        if (r.birthYearTo() < MIN_YEAR || r.birthYearFrom() > MAX_YEAR)
            throw new ValidationException("Birth years must overlap " + MIN_YEAR + "–" + MAX_YEAR);
        if (r.budgetCap() != null && r.budgetCap() < r.amountPerChild()) throw new ValidationException("Budget cap must cover at least one child");
    }

    public static Quote quote(List<District> districts, CampaignRequest r) {
        validate(r);
        int from = Math.max(r.birthYearFrom(), MIN_YEAR);
        int to = Math.min(r.birthYearTo(), MAX_YEAR);
        List<String> states = r.statesOrEmpty();
        long amount = r.amountPerChild();

        List<District> eligible = districts.stream()
                .filter(d -> !r.aspirationalOnlyOrFalse() || d.aspirational())
                .filter(d -> r.maxDevelopmentIndex() == null || d.developmentIndex() <= r.maxDevelopmentIndex())
                .filter(d -> states.isEmpty() || states.contains(d.state()))
                .sorted(Comparator.comparingInt(District::developmentIndex).thenComparing(District::code))
                .toList();

        boolean capped = r.budgetCap() != null;
        long remaining = capped ? r.budgetCap() : Long.MAX_VALUE;
        long eligibleChildren = 0, funded = 0;
        List<CohortAllocation> allocations = new ArrayList<>();
        Set<String> covered = new HashSet<>();
        for (District d : eligible) {
            for (int y = from; y <= to; y++) {
                long n = d.cohortSize(y);
                eligibleChildren += n;
                long take = capped ? Math.min(n, remaining / amount) : n;
                if (take > 0) {
                    long cost = take * amount;
                    allocations.add(new CohortAllocation(d.code(), y, take, cost));
                    covered.add(d.code());
                    funded += take;
                    if (capped) remaining -= cost;
                }
            }
        }
        return new Quote(eligibleChildren, funded, funded * amount, covered.size(), List.copyOf(allocations));
    }
}
