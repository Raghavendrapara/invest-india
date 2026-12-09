package io.github.raghavendrapara.pehlanivesh.domain;

import java.util.List;

public record CampaignRequest(
        String sponsorName,
        Integer amountPerChild,
        Integer birthYearFrom,
        Integer birthYearTo,
        Boolean aspirationalOnly,
        Integer maxDevelopmentIndex,
        List<String> states,
        Long budgetCap) {

    public boolean aspirationalOnlyOrFalse() {
        return Boolean.TRUE.equals(aspirationalOnly);
    }

    public List<String> statesOrEmpty() {
        return states == null ? List.of() : states.stream().filter(s -> s != null && !s.isBlank()).toList();
    }
}
