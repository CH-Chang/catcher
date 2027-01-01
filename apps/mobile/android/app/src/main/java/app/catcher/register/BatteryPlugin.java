package app.catcher.register;

import android.annotation.SuppressLint;
import android.app.ActivityManager;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.Locale;
import java.util.Set;

@CapacitorPlugin(name = "Battery")
public class BatteryPlugin extends Plugin {

    private static final Set<String> AUTO_START_MAKERS = Set.of(
        "xiaomi", "redmi", "poco", "oppo", "realme", "oneplus", "vivo", "huawei", "honor"
    );

    @PluginMethod
    public void read(PluginCall call) {
        JSObject state = new JSObject();
        state.put("isLimited", isRestricted() || !isExempt());
        state.put("needsAutoStart", AUTO_START_MAKERS.contains(Build.MANUFACTURER.toLowerCase(Locale.ROOT)));
        call.resolve(state);
    }

    @SuppressLint("BatteryLife")
    @PluginMethod
    public void relax(PluginCall call) {
        if (isRestricted()) {
            openSettings(call);
            return;
        }
        try {
            startActivityForResult(call, new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, app()), "finish");
        } catch (ActivityNotFoundException error) {
            openSettings(call);
        }
    }

    @PluginMethod
    public void openSettings(PluginCall call) {
        startActivityForResult(call, new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, app()), "finish");
    }

    @ActivityCallback
    private void finish(PluginCall call, ActivityResult result) {
        if (call != null) read(call);
    }

    private boolean isExempt() {
        return getContext().getSystemService(PowerManager.class).isIgnoringBatteryOptimizations(getContext().getPackageName());
    }

    private boolean isRestricted() {
        return Build.VERSION.SDK_INT >= Build.VERSION_CODES.P && getContext().getSystemService(ActivityManager.class).isBackgroundRestricted();
    }

    private Uri app() {
        return Uri.fromParts("package", getContext().getPackageName(), null);
    }
}
