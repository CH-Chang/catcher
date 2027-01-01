package app.catcher.register;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertThrows;

import org.junit.Test;

public class ReleaseTest {

    private static void expectNewer(String installed, String version, boolean expected) {
        assertEquals(installed + " -> " + version, expected, new Release(version, "").isNewerThan(installed));
    }

    @Test
    public void comparesEveryPartAsANumber() {
        expectNewer("1.0.0", "1.0.1", true);
        expectNewer("1.0.2", "1.0.10", true);
        expectNewer("1.9.9", "2.0.0", true);
        expectNewer("1.0", "1.0.1", true);
        expectNewer("1.0.0", "1.0.0", false);
        expectNewer("1.0.0", "1.0", false);
        expectNewer("1.0.10", "1.0.9", false);
    }

    @Test
    public void rejectsUnknownVersions() {
        assertThrows(NumberFormatException.class, () -> new Release("../1", "").isNewerThan("1.0.0"));
    }
}
