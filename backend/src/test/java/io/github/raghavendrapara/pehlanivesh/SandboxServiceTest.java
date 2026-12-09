package io.github.raghavendrapara.pehlanivesh;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.fasterxml.jackson.databind.ObjectMapper;
import io.github.raghavendrapara.pehlanivesh.domain.CampaignRequest;
import io.github.raghavendrapara.pehlanivesh.domain.MockAgencyGateway;
import io.github.raghavendrapara.pehlanivesh.domain.ValidationException;
import io.github.raghavendrapara.pehlanivesh.service.DistrictRepository;
import io.github.raghavendrapara.pehlanivesh.service.Models.Campaign;
import io.github.raghavendrapara.pehlanivesh.service.Models.DisbursementResult;
import io.github.raghavendrapara.pehlanivesh.service.NotFoundException;
import io.github.raghavendrapara.pehlanivesh.service.SandboxService;
import java.time.Clock;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class SandboxServiceTest {
    SandboxService svc;
    Campaign campaign;

    @BeforeEach
    void setUp() {
        svc = new SandboxService(new DistrictRepository(new ObjectMapper()), new MockAgencyGateway(), Clock.systemUTC());
        campaign = svc.createCampaign(new CampaignRequest("Test", 250, 2016, 2024, true, null, List.of(), null));
    }

    @Test
    void sameIdempotencyKeyNeverPaysTwice() {
        DisbursementResult first = svc.disburse(campaign.id(), "key-1");
        int lines = svc.ledger(null).size();
        DisbursementResult again = svc.disburse(campaign.id(), "key-1");
        assertTrue(again.replayed());
        assertEquals(first.amountConfirmed(), again.amountConfirmed());
        assertEquals(lines, svc.ledger(null).size(), "a replay must not add ledger lines");
    }

    @Test
    void retryCreditsOnlyRejectedBatchesAndReconciles() {
        DisbursementResult first = svc.disburse(campaign.id(), "a");
        assertTrue(first.batchesRejected() > 0, "mock agency should reject some first attempts");
        DisbursementResult retry = svc.disburse(campaign.id(), "b");
        assertEquals(first.batchesRejected(), retry.batchesSent());
        assertEquals(first.batchesConfirmed(), retry.batchesSkippedAlreadyConfirmed());
        assertEquals(campaign.totalCost(), first.amountConfirmed() + retry.amountConfirmed());

        var rec = svc.reconciliation();
        assertTrue(rec.balanced());
        assertTrue(rec.debitCreditBalanced());
        assertTrue(rec.rejectedBatches().isEmpty());
        assertEquals(campaign.totalCost(), rec.ledgerCreditTotal());
        assertEquals("DISBURSED", svc.listCampaigns().get(0).status());
    }

    @Test
    void childSeesGiftOnlyAfterConfirmation() {
        String id = "SIM-OD-KALA-2016-000001";
        assertEquals(0, svc.child(id).balance());
        svc.disburse(campaign.id(), "x");
        svc.disburse(campaign.id(), "y");
        assertEquals(250, svc.child(id).balance());
        assertEquals("CLAIMED", svc.claim(id).status());
    }

    @Test
    void rejectsBadInput() {
        assertThrows(NotFoundException.class, () -> svc.child("123412341234"));
        assertThrows(NotFoundException.class, () -> svc.disburse("CMP-404", "k"));
        assertThrows(ValidationException.class, () -> svc.disburse(campaign.id(), " "));
        assertThrows(ValidationException.class,
                () -> svc.createCampaign(new CampaignRequest("x", 250, 2020, 2016, false, null, null, null)));
    }
}
