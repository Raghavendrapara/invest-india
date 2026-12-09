package io.github.raghavendrapara.pehlanivesh.web;

import io.github.raghavendrapara.pehlanivesh.domain.CampaignRequest;
import io.github.raghavendrapara.pehlanivesh.domain.District;
import io.github.raghavendrapara.pehlanivesh.domain.Quote;
import io.github.raghavendrapara.pehlanivesh.service.Models.Campaign;
import io.github.raghavendrapara.pehlanivesh.service.Models.ChildAccount;
import io.github.raghavendrapara.pehlanivesh.service.Models.Dashboard;
import io.github.raghavendrapara.pehlanivesh.service.Models.DisbursementResult;
import io.github.raghavendrapara.pehlanivesh.service.Models.LedgerEntry;
import io.github.raghavendrapara.pehlanivesh.service.Models.Pledge;
import io.github.raghavendrapara.pehlanivesh.service.Models.ReconciliationReport;
import io.github.raghavendrapara.pehlanivesh.service.SandboxService;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** HTTP surface of docs/api/openapi.yaml. */
@RestController
@RequestMapping("/api")
public class SandboxController {
    private final SandboxService svc;

    public SandboxController(SandboxService svc) {
        this.svc = svc;
    }

    @GetMapping("/districts")
    public List<District> districts() {
        return svc.districts();
    }

    @PostMapping("/campaigns/quote")
    public Quote quote(@RequestBody CampaignRequest r) {
        return svc.quote(r);
    }

    @GetMapping("/campaigns")
    public List<Campaign> campaigns() {
        return svc.listCampaigns();
    }

    @PostMapping("/campaigns")
    @ResponseStatus(HttpStatus.CREATED)
    public Campaign create(@RequestBody CampaignRequest r) {
        return svc.createCampaign(r);
    }

    @PostMapping("/campaigns/{id}/disburse")
    public DisbursementResult disburse(@PathVariable String id,
                                       @RequestHeader(value = "Idempotency-Key", required = false) String key) {
        return svc.disburse(id, key);
    }

    @GetMapping("/ledger")
    public List<LedgerEntry> ledger(@RequestParam(required = false) String campaignId) {
        return svc.ledger(campaignId);
    }

    @GetMapping("/reconciliation")
    public ReconciliationReport reconciliation() {
        return svc.reconciliation();
    }

    @GetMapping("/dashboard")
    public Dashboard dashboard() {
        return svc.dashboard();
    }

    @GetMapping("/children/sample")
    public List<String> sample() {
        return svc.sampleChildren();
    }

    @GetMapping("/children/{simId}")
    public ChildAccount child(@PathVariable String simId) {
        return svc.child(simId);
    }

    @PostMapping("/children/{simId}/claim")
    public ChildAccount claim(@PathVariable String simId) {
        return svc.claim(simId);
    }

    @GetMapping("/pledges")
    public List<Pledge> pledges() {
        return svc.pledges();
    }

    @PostMapping("/pledges")
    @ResponseStatus(HttpStatus.CREATED)
    public Pledge pledge(@RequestBody Pledge p) {
        return svc.createPledge(p);
    }

    /** Sandbox only: wipes in-memory state. */
    @PostMapping("/admin/reset")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void reset() {
        svc.reset();
    }
}
