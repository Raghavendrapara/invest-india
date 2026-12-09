package io.github.raghavendrapara.pehlanivesh.domain;

/** FNV-1a 32-bit over UTF-16 code units. Must match fnv1a() in frontend/js/api/core.js. */
public final class Hashing {
    private Hashing() {}

    public static long fnv1a(String s) {
        long h = 0x811c9dc5L;
        for (int i = 0; i < s.length(); i++) {
            h ^= s.charAt(i);
            h = (h * 0x01000193L) & 0xffffffffL;
        }
        return h;
    }
}
