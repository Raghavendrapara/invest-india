package io.github.raghavendrapara.pehlanivesh.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.github.raghavendrapara.pehlanivesh.domain.District;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Repository;

/** Loads the synthetic district data bundled from frontend/data/districts.json. */
@Repository
public class DistrictRepository {
    private final List<District> districts;
    private final Map<String, District> byCode;

    public DistrictRepository(ObjectMapper mapper) {
        try (InputStream in = new ClassPathResource("data/districts.json").getInputStream()) {
            JsonNode root = mapper.readTree(in);
            this.districts = List.of(mapper.treeToValue(root.get("districts"), District[].class));
        } catch (IOException e) {
            throw new UncheckedIOException("Could not load data/districts.json", e);
        }
        this.byCode = districts.stream()
                .collect(Collectors.toMap(District::code, Function.identity(), (a, b) -> a, LinkedHashMap::new));
    }

    public List<District> all() {
        return districts;
    }

    public Map<String, District> byCode() {
        return byCode;
    }
}
