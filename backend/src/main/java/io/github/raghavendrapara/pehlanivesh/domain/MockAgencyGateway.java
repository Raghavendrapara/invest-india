package io.github.raghavendrapara.pehlanivesh.domain;

/** Rejects about 1 in 7 batches on their first attempt only, so the retry path gets exercised. */
public class MockAgencyGateway implements AgencyGateway {
    @Override
    public Result submit(String batchId, long amount, int attempt) {
        if (attempt == 1 && Hashing.fnv1a(batchId) % 7 == 0) {
            return new Result(false, "Cohort file checksum mismatch at agency (simulated)");
        }
        return new Result(true, null);
    }
}
