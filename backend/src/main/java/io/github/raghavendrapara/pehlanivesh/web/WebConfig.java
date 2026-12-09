package io.github.raghavendrapara.pehlanivesh.web;

import io.github.raghavendrapara.pehlanivesh.domain.AgencyGateway;
import io.github.raghavendrapara.pehlanivesh.domain.MockAgencyGateway;
import java.time.Clock;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebConfig implements WebMvcConfigurer {
    private final List<String> origins;

    public WebConfig(@Value("${sandbox.cors-origins:}") List<String> origins) {
        this.origins = origins;
    }

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**")
                .allowedOrigins(origins.toArray(String[]::new))
                .allowedMethods("GET", "POST")
                .allowedHeaders("Content-Type", "Idempotency-Key");
    }

    /** Swap for a real adapter to the record-keeping agency's bulk-credit interface. */
    @Bean
    AgencyGateway agencyGateway() {
        return new MockAgencyGateway();
    }

    @Bean
    Clock clock() {
        return Clock.systemUTC();
    }
}
