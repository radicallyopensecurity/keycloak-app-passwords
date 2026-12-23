package org.radicallyopensecurity.keycloak.app_passwords;

import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.Response;
import java.time.Duration;
import java.util.HashMap;
import java.util.Map;
import java.util.function.LongSupplier;
import java.util.function.Supplier;

// Shared by generation and verification in this JVM. Never queue requests waiting for heap.
final class HashBudget {

    private static final long WINDOW = Duration.ofMinutes(1).toNanos();
    private static final int MAX_USERS = 4096;
    private final Map<Principal, Integer> counts = new HashMap<>();
    private final LongSupplier clock;
    private long start;
    private int active;

    private record Principal(String realm, String user) {}

    HashBudget(LongSupplier clock) {
        this.clock = clock;
        start = clock.getAsLong();
    }

    <T> T run(String realm, String user, Supplier<T> work) {
        acquire(new Principal(realm, user));
        try {
            return work.get();
        } finally {
            synchronized (this) {
                active--;
            }
        }
    }

    private synchronized void acquire(Principal principal) {
        long now = clock.getAsLong();
        if (now - start >= WINDOW) {
            start = now;
            counts.clear();
        }
        int count = counts.getOrDefault(principal, 0);
        if (active >= 2 || count >= 20 || (count == 0 && counts.size() >= MAX_USERS)) {
            throw new WebApplicationException(Response.status(429).header("Retry-After", "60").build());
        }
        counts.put(principal, count + 1);
        active++;
    }
}
