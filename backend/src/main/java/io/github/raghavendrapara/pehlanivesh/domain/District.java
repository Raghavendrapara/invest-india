package io.github.raghavendrapara.pehlanivesh.domain;

import java.util.Map;

/** Synthetic district reference data. See frontend/data/districts.json. */
public record District(
        String code,
        String name,
        String state,
        boolean aspirational,
        int developmentIndex,
        double baselineClaimRate,
        Map<String, Integer> childrenByBirthYear) {

    public long cohortSize(int birthYear) {
        Integer n = childrenByBirthYear.get(String.valueOf(birthYear));
        return n == null ? 0 : n;
    }
}
