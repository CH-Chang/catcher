package app.catcher.register;

import android.content.Context;
import java.io.IOException;
import java.net.HttpURLConnection;
import java.net.URL;
import org.chromium.net.CronetEngine;

final class Http {

    private static final int TIMEOUT = 15_000;
    private static CronetEngine engine;

    private Http() {}

    static HttpURLConnection open(Context context, String url) throws IOException {
        HttpURLConnection connection = (HttpURLConnection) loadEngine(context).openConnection(new URL(url));
        connection.setReadTimeout(TIMEOUT);
        return connection;
    }

    private static synchronized CronetEngine loadEngine(Context context) {
        if (engine == null) engine = new CronetEngine.Builder(context.getApplicationContext()).build();
        return engine;
    }
}
