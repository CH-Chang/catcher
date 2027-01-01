package app.catcher.register;

import android.Manifest;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

@CapacitorPlugin(name = "Background", permissions = @Permission(alias = "notices", strings = Manifest.permission.POST_NOTIFICATIONS))
public class BackgroundPlugin extends Plugin {

    private Schedule schedule;

    @Override
    public void load() {
        schedule = new Schedule(getContext());
        open(getActivity().getIntent());
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        open(intent);
    }

    private void open(Intent intent) {
        String planId = intent.getStringExtra("planId");
        boolean isReopened = (intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0;
        intent.removeExtra("planId");
        if (planId == null || isReopened) return;
        RegistrationService.cancel(getContext(), planId);
        JSObject event = new JSObject();
        event.put("planId", planId);
        notifyListeners("open", event, true);
    }

    @PluginMethod
    public void read(PluginCall call) {
        JSObject state = new JSObject();
        state.put("state", readState());
        call.resolve(state);
    }

    private String readState() {
        boolean isAllowed = NotificationManagerCompat.from(getContext()).areNotificationsEnabled();
        if (isAllowed) return schedule.isEnabled() ? "on" : "off";
        boolean canAsk = Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && getPermissionState("notices") != PermissionState.DENIED;
        return canAsk ? "off" : "blocked";
    }

    @PluginMethod
    public void enable(PluginCall call) {
        if (NotificationManagerCompat.from(getContext()).areNotificationsEnabled()) finishEnabling(call);
        else requestPermissionForAlias("notices", call, "finishEnabling");
    }

    @PermissionCallback
    private void finishEnabling(PluginCall call) {
        if (NotificationManagerCompat.from(getContext()).areNotificationsEnabled()) {
            schedule.setEnabled(true);
            if (!schedule.isExact()) {
                Uri app = Uri.fromParts("package", getContext().getPackageName(), null);
                getActivity().startActivity(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, app));
            }
        }
        read(call);
    }

    @PluginMethod
    public void disable(PluginCall call) {
        schedule.setEnabled(false);
        read(call);
    }

    @PluginMethod
    public void sync(PluginCall call) {
        schedule.replace(call.getArray("wakeUps", new JSArray()));
        call.resolve();
    }

    @PluginMethod
    public void show(PluginCall call) {
        new Notices(getContext()).show(call.getString("title"), call.getString("body"), null);
        call.resolve();
    }
}
