package io.github.raghavendrapara.pehlanivesh.domain;

/**
 * Port to the central record-keeping agency that actually credits accounts.
 * The sandbox uses {@link MockAgencyGateway}; a real deployment would implement
 * this against the agency's bulk-credit interface.
 */
public interface AgencyGateway {
    record Result(boolean confirmed, String reason) {}

    Result submit(String batchId, long amount, int attempt);
}
