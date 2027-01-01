package app.catcher.register;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.provider.Settings;
import androidx.activity.result.ActivityResult;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.IOException;

@CapacitorPlugin(name = "AppUpdate")
public class AppUpdatePlugin extends Plugin {

    private AppUpdates updates;
    private volatile Release release;

    @Override
    public void load() {
        updates = new AppUpdates(getContext());
        UpdateJob.schedule(getContext());
    }

    @PluginMethod
    public void read(PluginCall call) {
        call.resolve(new JSObject().put("version", updates.readVersion()));
    }

    @PluginMethod
    public void find(PluginCall call) {
        AppUpdates.worker.execute(() -> {
            try {
                Release found = updates.find();
                JSObject reply = new JSObject();
                if (found != null) {
                    release = found;
                    updates.claimNotice(found);
                    reply.put("version", found.version());
                }
                call.resolve(reply);
            } catch (IOException error) {
                call.reject("檢查更新失敗，請稍後再試", error);
            }
        });
    }

    @PluginMethod
    public void install(PluginCall call) {
        if (canInstall()) {
            download(call);
            return;
        }
        Uri app = Uri.fromParts("package", getContext().getPackageName(), null);
        startActivityForResult(call, new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, app), "continueInstalling");
    }

    @ActivityCallback
    private void continueInstalling(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (canInstall()) download(call);
        else call.reject("請允許 CATCHER 安裝應用程式，才能更新");
    }

    private boolean canInstall() {
        return getContext().getPackageManager().canRequestPackageInstalls();
    }

    private void download(PluginCall call) {
        AppUpdates.worker.execute(() -> {
            try {
                File apk = updates.download(release, (percent) -> notifyListeners("progress", new JSObject().put("percent", percent)));
                if (RegistrationService.isActive()) {
                    call.reject("正在背景登錄，完成後再更新");
                    return;
                }
                openInstaller(apk);
                call.resolve();
            } catch (IOException error) {
                call.reject("下載更新失敗，請稍後再試", error);
            } catch (ActivityNotFoundException error) {
                call.reject("這台裝置無法開啟安裝程式", error);
            }
        });
    }

    private void openInstaller(File apk) {
        Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".updates", apk);
        getActivity().startActivity(
            new Intent(Intent.ACTION_VIEW)
                .setDataAndType(uri, "application/vnd.android.package-archive")
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        );
    }
}
