package io.github.raghavendrapara.pehlanivesh.domain;

import java.util.List;

public record Quote(long eligibleChildren, long fundedChildren, long totalCost, int districtsCovered,
                    List<CohortAllocation> allocations) {}
