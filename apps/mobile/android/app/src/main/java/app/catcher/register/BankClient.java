package app.catcher.register;

import android.util.Base64;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Iterator;
import java.util.concurrent.TimeUnit;
import kotlin.Pair;
import okhttp3.Call;
import okhttp3.Callback;
import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.RequestBody;
import okhttp3.Response;
import org.json.JSONException;

final class BankClient {

    interface Listener {
        void onReply(JSObject reply);

        void onFailure(String message);
    }

    private static final OkHttpClient client = new OkHttpClient.Builder()
        .followRedirects(false)
        .followSslRedirects(false)
        .callTimeout(15, TimeUnit.SECONDS)
        .build();

    private BankClient() {}

    static void send(JSObject request, Listener listener) {
        try {
            client.newCall(createRequest(request)).enqueue(new Reply(listener));
        } catch (IllegalArgumentException | JSONException error) {
            listener.onFailure(error.getMessage());
        }
    }

    private static Request createRequest(JSObject options) throws JSONException {
        String body = options.getString("body");
        Request.Builder request = new Request.Builder()
            .url(options.getString("url", ""))
            .method(options.getString("method", "GET"), body == null ? null : RequestBody.create(body.getBytes(StandardCharsets.UTF_8)));
        JSObject headers = options.getJSObject("headers", new JSObject());
        for (Iterator<String> names = headers.keys(); names.hasNext(); ) {
            String name = names.next();
            request.header(name, headers.getString(name, ""));
        }
        return request.build();
    }

    private record Reply(Listener listener) implements Callback {
        @Override
        public void onFailure(Call call, IOException error) {
            listener.onFailure(error.getMessage());
        }

        @Override
        public void onResponse(Call call, Response response) {
            try (response) {
                JSArray headers = new JSArray();
                for (Pair<? extends String, ? extends String> header : response.headers()) {
                    headers.put(new JSArray().put(header.getFirst()).put(header.getSecond()));
                }
                JSObject reply = new JSObject();
                reply.put("status", response.code());
                reply.put("headers", headers);
                reply.put("body", Base64.encodeToString(response.body().bytes(), Base64.NO_WRAP));
                listener.onReply(reply);
            } catch (IOException error) {
                listener.onFailure(error.getMessage());
            }
        }
    }
}
