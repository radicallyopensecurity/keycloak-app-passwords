package org.radicallyopensecurity.keycloak.app_passwords;

import static org.junit.jupiter.api.Assertions.*;

import jakarta.ws.rs.WebApplicationException;
import java.time.Duration;
import java.util.concurrent.atomic.AtomicLong;
import org.junit.jupiter.api.Test;

class HashBudgetTest {

    @Test
    void releasesCapacityAfterFailureAndRejectsExcessWork() {
        HashBudget budget = new HashBudget(() -> 0L);
        assertThrows(IllegalStateException.class, () ->
            budget.run("r", "u", () -> {
                throw new IllegalStateException();
            })
        );
        budget.run("r", "u", () ->
            budget.run("r", "v", () -> {
                WebApplicationException error = assertThrows(WebApplicationException.class, () ->
                    budget.run("r", "w", () -> fail("over capacity"))
                );
                assertEquals(429, error.getResponse().getStatus());
                return true;
            })
        );
    }

    @Test
    void resetsEachWindowAndSeparatesRealms() {
        AtomicLong clock = new AtomicLong();
        HashBudget budget = new HashBudget(clock::get);
        for (int i = 0; i < 20; i++) {
            budget.run("a", "u", () -> true);
        }
        assertThrows(WebApplicationException.class, () -> budget.run("a", "u", () -> true));
        assertTrue(budget.run("b", "u", () -> true));
        clock.set(Duration.ofMinutes(1).toNanos());
        assertTrue(budget.run("a", "u", () -> true));
    }
}
