package app.catcher.register;

import android.content.Context;
import android.util.Base64;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.nio.charset.StandardCharsets;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONException;

final class BankClient {

    interface Listener {
        void onReply(JSObject reply);

        void onFailure(String message);
    }

    private static final ExecutorService workers = Executors.newCachedThreadPool();

    private BankClient() {}

    static void send(Context context, JSObject request, Listener listener) {
        workers.execute(() -> {
            JSObject reply;
            try {
                reply = exchange(context, request);
            } catch (IOException | JSONException | IllegalArgumentException error) {
                listener.onFailure(error.getMessage());
                return;
            }
            listener.onReply(reply);
        });
    }

    private static JSObject exchange(Context context, JSObject request) throws IOException, JSONException {
        HttpURLConnection connection = Http.open(context, request.getString("url", ""));
        try {
            connection.setInstanceFollowRedirects(false);
            connection.setRequestMethod(request.getString("method", "GET"));
            JSObject headers = request.getJSObject("headers", new JSObject());
            for (Iterator<String> names = headers.keys(); names.hasNext(); ) {
                String name = names.next();
                connection.setRequestProperty(name, headers.getString(name, ""));
            }
            String body = request.getString("body");
            if (body != null) write(connection, body.getBytes(StandardCharsets.UTF_8));
            int status = connection.getResponseCode();
            return new JSObject()
                .put("status", status)
                .put("headers", readHeaders(connection))
                .put("body", Base64.encodeToString(readBody(connection, status), Base64.NO_WRAP));
        } finally {
            connection.disconnect();
        }
    }

    private static void write(HttpURLConnection connection, byte[] body) throws IOException {
        connection.setDoOutput(true);
        connection.setFixedLengthStreamingMode(body.length);
        try (OutputStream output = connection.getOutputStream()) {
            output.write(body);
        }
    }

    private static JSArray readHeaders(HttpURLConnection connection) {
        JSArray headers = new JSArray();
        for (Map.Entry<String, List<String>> header : connection.getHeaderFields().entrySet()) {
            if (header.getKey() == null) continue;
            for (String value : header.getValue()) headers.put(new JSArray().put(header.getKey()).put(value));
        }
        return headers;
    }

    private static byte[] readBody(HttpURLConnection connection, int status) throws IOException {
        if (status >= 300 && status < 400) return new byte[0];
        try (InputStream input = status < 400 ? connection.getInputStream() : connection.getErrorStream()) {
            ByteArrayOutputStream body = new ByteArrayOutputStream();
            byte[] buffer = new byte[16 * 1024];
            for (int count; input != null && (count = input.read(buffer)) != -1; ) body.write(buffer, 0, count);
            return body.toByteArray();
        }
    }
}
