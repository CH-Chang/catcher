package app.catcher.register;

import android.annotation.SuppressLint;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.core.app.RemoteInput;
import androidx.core.app.ServiceCompat;
import androidx.webkit.JavaScriptReplyProxy;
import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewCompat;
import com.getcapacitor.JSObject;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.json.JSONException;

public class RegistrationService extends Service {

    static final String ANSWER = "answer";
    static final String CANCEL = "cancel";
    private static final String ORIGIN = "https://localhost";
    private static final long LONGEST_RUN = 60 * 60_000;

    private final Handler main = new Handler(Looper.getMainLooper());
    private final Map<String, WakeUp> running = new HashMap<>();
    private final Map<String, Integer> questions = new HashMap<>();
    private final List<JSObject> queued = new ArrayList<>();
    private Notices notices;
    private CodeReader reader;
    private PowerManager.WakeLock wakeLock;
    private WebView page;
    private JavaScriptReplyProxy port;

    static void cancel(Context context, String planId) {
        if (isActive) context.startService(new Intent(context, RegistrationService.class).setAction(CANCEL).putExtra("planId", planId));
    }

    private static volatile boolean isActive;

    static boolean isActive() {
        return isActive;
    }

    @Override
    public void onCreate() {
        isActive = true;
        notices = new Notices(this);
        reader = new CodeReader(this);
        wakeLock = getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "catcher:registration");
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String planId = intent.getStringExtra("planId");
        boolean isRepeated = (flags & START_FLAG_REDELIVERY) != 0;
        if (intent.getAction() == null) run(WakeUp.from(intent));
        else if (isRepeated) notices.clearCode(planId);
        else if (ANSWER.equals(intent.getAction())) answer(planId, RemoteInput.getResultsFromIntent(intent));
        else cancel(planId);
        if (running.isEmpty()) stopSelf();
        return START_REDELIVER_INTENT;
    }

    private void run(WakeUp wakeUp) {
        running.put(wakeUp.planId(), wakeUp);
        showProgress();
        wakeLock.acquire(LONGEST_RUN);
        begin(wakeUp);
    }

    private void begin(WakeUp wakeUp) {
        if (page == null) page = createPage();
        JSObject event = new JSObject();
        event.put("type", "run");
        event.put("planId", wakeUp.planId());
        event.put("opensAt", wakeUp.opensAt());
        post(event);
    }

    private void answer(String planId, Bundle results) {
        WakeUp wakeUp = running.get(planId);
        Integer question = questions.remove(planId);
        if (wakeUp == null || question == null || results == null) {
            notices.confirmCode(planId, "");
            notices.clearCode(planId);
            notices.show("這次登錄已經結束", "請開啟 CATCHER 重新登錄。", planId);
            return;
        }
        notices.confirmCode(planId, wakeUp.name());
        resolve(port, question, String.valueOf(results.getCharSequence(Notices.CODE)).trim());
    }

    private void cancel(String planId) {
        notices.clearCode(planId);
        JSObject event = new JSObject();
        event.put("type", "cancel");
        event.put("planId", planId);
        if (running.containsKey(planId)) post(event);
    }

    private void finish(String planId) {
        notices.clearCode(planId);
        questions.remove(planId);
        running.remove(planId);
        if (running.isEmpty()) stopSelf();
        else showProgress();
    }

    private void showProgress() {
        ServiceCompat.startForeground(
            this,
            Notices.PROGRESS,
            notices.createProgress(running.values().stream().map(WakeUp::name).collect(Collectors.joining("、"))),
            ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC
        );
    }

    @SuppressLint("SetJavaScriptEnabled")
    private WebView createPage() {
        WebViewAssetLoader.PathHandler assets = new WebViewAssetLoader.AssetsPathHandler(this);
        WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
            .setDomain(Uri.parse(ORIGIN).getHost())
            .addPathHandler("/", (path) -> assets.handle("public/" + path))
            .build();
        WebView view = new WebView(this);
        view.getSettings().setJavaScriptEnabled(true);
        view.getSettings().setDomStorageEnabled(true);
        view.setWebViewClient(
            new WebViewClient() {
                @Override
                public WebResourceResponse shouldInterceptRequest(WebView source, WebResourceRequest request) {
                    return loader.shouldInterceptRequest(request.getUrl());
                }

                @Override
                public boolean onRenderProcessGone(WebView source, RenderProcessGoneDetail detail) {
                    restart();
                    return true;
                }
            }
        );
        WebViewCompat.addWebMessageListener(view, "background", Set.of(ORIGIN), (source, message, origin, isMainFrame, reply) -> {
            try {
                receive(new JSObject(message.getData()), reply);
            } catch (JSONException error) {
                throw new IllegalArgumentException(error);
            }
        });
        view.loadUrl(ORIGIN + "/background.html");
        return view;
    }

    private void restart() {
        closePage();
        running.keySet().forEach(notices::clearCode);
        running.values().forEach(this::begin);
    }

    private void closePage() {
        main.removeCallbacksAndMessages(null);
        questions.clear();
        queued.clear();
        port = null;
        if (page != null) page.destroy();
        page = null;
    }

    private void receive(JSObject message, JavaScriptReplyProxy reply) throws JSONException {
        int id = message.getInt("id");
        JSObject data = message.getJSObject("data", new JSObject());
        switch (message.getString("method", "")) {
            case "ready" -> {
                port = reply;
                queued.forEach(this::post);
                queued.clear();
            }
            case "send" -> BankClient.send(this, data, new BankClient.Listener() {
                @Override
                public void onReply(JSObject value) {
                    main.post(() -> resolve(reply, id, value));
                }

                @Override
                public void onFailure(String error) {
                    main.post(() -> settle(reply, id, "error", String.valueOf(error)));
                }
            });
            case "sleep" -> main.postDelayed(() -> resolve(reply, id, true), data.getLong("milliseconds"));
            case "sync" -> {
                new Schedule(this).replace(data.getJSONArray("wakeUps"));
                resolve(reply, id, true);
            }
            case "read" -> {
                JSObject value = new JSObject();
                value.put("value", new SecureStore(this).read(data.getString("name")));
                resolve(reply, id, value);
            }
            case "write" -> {
                new SecureStore(this).write(data.getString("name"), data.getString("value"));
                resolve(reply, id, true);
            }
            case "remove" -> {
                new SecureStore(this).remove(data.getString("name"));
                resolve(reply, id, true);
            }
            case "show" -> notices.show(data.getString("title"), data.getString("body"), data.getString("planId"));
            case "prepareCodeReader" -> reader.prepare(
                () -> main.post(() -> resolve(reply, id, true)),
                (error) -> main.post(() -> settle(reply, id, "error", error))
            );
            case "readCode" -> reader.read(
                data.getString("image"),
                (code) -> main.post(() -> resolve(reply, id, code)),
                (error) -> main.post(() -> settle(reply, id, "error", error))
            );
            case "askCode" -> {
                questions.put(data.getString("planId"), id);
                notices.askCode(data);
            }
            case "finish" -> finish(data.getString("planId"));
            default -> throw new IllegalArgumentException(message.toString());
        }
    }

    private void resolve(JavaScriptReplyProxy target, int id, Object value) {
        settle(target, id, "value", value);
    }

    private void settle(JavaScriptReplyProxy target, int id, String result, Object value) {
        JSObject event = new JSObject();
        event.put("type", "settle");
        event.put("id", id);
        event.put(result, value);
        if (target == port && port != null) port.postMessage(event.toString());
    }

    private void post(JSObject event) {
        if (port == null) queued.add(event);
        else port.postMessage(event.toString());
    }

    @Override
    public void onDestroy() {
        isActive = false;
        closePage();
        reader.close();
        if (wakeLock.isHeld()) wakeLock.release();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
