package io.github.raghavendrapara.pehlanivesh;

import static org.hamcrest.Matchers.greaterThan;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
class ApiTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;

    static final String DELL_STYLE = """
            {"sponsorName":"Example","amountPerChild":250,"birthYearFrom":2016,"birthYearTo":2024,"aspirationalOnly":true}""";

    @BeforeEach
    void reset() throws Exception {
        mvc.perform(post("/api/admin/reset")).andExpect(status().isNoContent());
    }

    @Test
    void endToEndFlow() throws Exception {
        mvc.perform(get("/api/districts")).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(62));
        mvc.perform(post("/api/campaigns/quote").contentType(MediaType.APPLICATION_JSON).content(DELL_STYLE))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fundedChildren").value(15582469))
                .andExpect(jsonPath("$.totalCost").value(3895617250L));

        String body = mvc.perform(post("/api/campaigns").contentType(MediaType.APPLICATION_JSON).content(DELL_STYLE))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        String id = mapper.readTree(body).get("id").asText();

        mvc.perform(post("/api/campaigns/" + id + "/disburse").header("Idempotency-Key", "k1"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.replayed").value(false));
        mvc.perform(post("/api/campaigns/" + id + "/disburse").header("Idempotency-Key", "k1"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.replayed").value(true));
        mvc.perform(post("/api/campaigns/" + id + "/disburse").header("Idempotency-Key", "k2"))
                .andExpect(jsonPath("$.batchesRejected").value(0));

        mvc.perform(get("/api/reconciliation"))
                .andExpect(jsonPath("$.balanced").value(true))
                .andExpect(jsonPath("$.ledgerCreditTotal").value(3895617250L));
        mvc.perform(get("/api/dashboard")).andExpect(jsonPath("$.childrenFunded").value(15582469));

        JsonNode sample = mapper.readTree(mvc.perform(get("/api/children/sample")).andReturn().getResponse().getContentAsString());
        mvc.perform(get("/api/children/" + sample.get(0).asText())).andExpect(jsonPath("$.balance").value(greaterThan(0)));
    }

    @Test
    void errorsAreJsonMessages() throws Exception {
        mvc.perform(get("/api/children/123412341234")).andExpect(status().isNotFound()).andExpect(jsonPath("$.message").exists());
        mvc.perform(post("/api/campaigns/quote").contentType(MediaType.APPLICATION_JSON).content("{\"sponsorName\":\"\"}"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.message").value("Sponsor name is required"));
        mvc.perform(post("/api/campaigns/CMP-1/disburse")).andExpect(status().isBadRequest());
    }

    @Test
    void corsAllowsGithubPages() throws Exception {
        mvc.perform(options("/api/dashboard")
                        .header("Origin", "https://raghavendrapara.github.io")
                        .header("Access-Control-Request-Method", "GET"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "https://raghavendrapara.github.io"));
    }
}
