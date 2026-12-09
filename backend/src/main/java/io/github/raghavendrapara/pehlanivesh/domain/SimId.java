package io.github.raghavendrapara.pehlanivesh.domain;

import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Sandbox child ID: SIM-<DISTRICT>-<YEAR>-<SERIAL>, e.g. SIM-BR-ARAR-2019-000123. */
public record SimId(String value, District district, int birthYear, long serial) {
    private static final Pattern RE = Pattern.compile("^SIM-([A-Z]{2}-[A-Z]{1,4})-(\\d{4})-(\\d{6})$");

    public static Optional<SimId> parse(String raw, Map<String, District> byCode) {
        if (raw == null) return Optional.empty();
        Matcher m = RE.matcher(raw.trim().toUpperCase(Locale.ROOT));
        if (!m.matches()) return Optional.empty();
        District d = byCode.get(m.group(1));
        if (d == null) return Optional.empty();
        int year = Integer.parseInt(m.group(2));
        long serial = Long.parseLong(m.group(3));
        if (serial < 1 || serial > d.cohortSize(year)) return Optional.empty();
        return Optional.of(new SimId(format(d.code(), year, serial), d, year, serial));
    }

    public static String format(String districtCode, int year, long serial) {
        return "SIM-%s-%d-%06d".formatted(districtCode, year, serial);
    }

    /** Would this guardian have claimed without prompting? Deterministic, synthetic. */
    public static boolean baselineClaimed(String simId, double rate) {
        return Hashing.fnv1a(simId) % 1000 < Math.round(rate * 1000);
    }
}
