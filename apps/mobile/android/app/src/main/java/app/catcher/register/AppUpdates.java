package app.catcher.register;

import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.function.IntConsumer;
import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.Response;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

final class AppUpdates {

    static final ExecutorService worker = Executors.newSingleThreadExecutor();
    private static final String LATEST = "https://api.github.com/repos/CH-Chang/catcher/releases/latest";
    private static final String NOTICED = "noticed";
    private static final OkHttpClient client = new OkHttpClient.Builder().followSslRedirects(false).build();

    private final Context context;
    private final SharedPreferences store;
    private final File folder;

    AppUpdates(Context context) {
        this.context = context;
        store = context.getSharedPreferences("updates", Context.MODE_PRIVATE);
        folder = new File(context.getCacheDir(), "updates");
    }

    String readVersion() {
        try {
            return context.getPackageManager().getPackageInfo(context.getPackageName(), 0).versionName;
        } catch (PackageManager.NameNotFoundException error) {
            throw new IllegalStateException(error);
        }
    }

    Release find() throws IOException {
        Request request = new Request.Builder().url(LATEST).header("Accept", "application/vnd.github+json").build();
        try (Response response = client.newCall(request).execute()) {
            if (!response.isSuccessful()) throw new IOException("HTTP " + response.code());
            Release release = parse(new JSONObject(response.body().string()));
            if (release != null && release.isNewerThan(readVersion())) return release;
            keepOnly(null);
            return null;
        } catch (JSONException | NumberFormatException error) {
            throw new IOException(error);
        }
    }

    private static Release parse(JSONObject latest) throws JSONException {
        String version = latest.getString("tag_name").replaceFirst("^v", "");
        JSONArray assets = latest.getJSONArray("assets");
        for (int index = 0; index < assets.length(); index += 1) {
            JSONObject asset = assets.getJSONObject(index);
            if (asset.getString("name").endsWith(".apk")) return new Release(version, asset.getString("browser_download_url"));
        }
        return null;
    }

    boolean claimNotice(Release release) {
        if (release.version().equals(store.getString(NOTICED, null))) return false;
        store.edit().putString(NOTICED, release.version()).apply();
        return true;
    }

    File download(Release release, IntConsumer onProgress) throws IOException {
        File apk = new File(folder, "catcher-" + release.version() + ".apk");
        keepOnly(apk);
        if (apk.exists()) return apk;
        if (!folder.isDirectory() && !folder.mkdirs()) throw new IOException("Cannot create " + folder);
        File part = new File(folder, "download");
        try (
            Response response = client.newCall(new Request.Builder().url(release.url()).build()).execute();
            FileOutputStream output = new FileOutputStream(part)
        ) {
            if (!response.isSuccessful()) throw new IOException("HTTP " + response.code());
            copy(response.body().byteStream(), output, response.body().contentLength(), onProgress);
        }
        if (!part.renameTo(apk)) throw new IOException("Cannot save " + apk);
        return apk;
    }

    private static void copy(InputStream input, FileOutputStream output, long total, IntConsumer onProgress) throws IOException {
        byte[] buffer = new byte[64 * 1024];
        long received = 0;
        int shown = -1;
        for (int count; (count = input.read(buffer)) != -1; ) {
            output.write(buffer, 0, count);
            received += count;
            int percent = total > 0 ? (int) ((received * 100) / total) : 0;
            if (percent != shown) onProgress.accept(percent);
            shown = percent;
        }
    }

    private void keepOnly(File apk) {
        File[] files = folder.listFiles((file) -> !file.equals(apk));
        if (files != null) for (File file : files) file.delete();
    }
}
