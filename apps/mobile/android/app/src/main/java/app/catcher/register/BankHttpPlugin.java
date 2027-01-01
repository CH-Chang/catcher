package app.catcher.register;

import android.util.Base64;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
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

@CapacitorPlugin(name = "BankHttp")
public class BankHttpPlugin extends Plugin {

    private final OkHttpClient client = new OkHttpClient.Builder()
        .followRedirects(false)
        .followSslRedirects(false)
        .callTimeout(15, TimeUnit.SECONDS)
        .build();

    @PluginMethod
    public void send(PluginCall call) {
        try {
            client.newCall(createRequest(call)).enqueue(new Reply(call));
        } catch (IllegalArgumentException error) {
            call.reject(error.getMessage());
        }
    }

    private static Request createRequest(PluginCall call) {
        String body = call.getString("body");
        Request.Builder request = new Request.Builder()
            .url(call.getString("url", ""))
            .method(call.getString("method", "GET"), body == null ? null : RequestBody.create(body.getBytes(StandardCharsets.UTF_8)));
        JSObject headers = call.getObject("headers", new JSObject());
        for (Iterator<String> names = headers.keys(); names.hasNext(); ) {
            String name = names.next();
            request.header(name, headers.getString(name, ""));
        }
        return request.build();
    }

    private record Reply(PluginCall plugin) implements Callback {
        @Override
        public void onFailure(Call call, IOException error) {
            plugin.reject(error.getMessage());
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
                plugin.resolve(reply);
            } catch (IOException error) {
                plugin.reject(error.getMessage());
            }
        }
    }
}
