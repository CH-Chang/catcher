package app.catcher.register;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONException;

final class Schedule {

    private static final long LATEST_START = 30 * 60_000;
    private static final String ENABLED = "enabled";
    private static final String WAKE_UPS = "wakeUps";
    private static final String STARTED = "started:";

    private final Context context;
    private final AlarmManager alarms;
    private final SharedPreferences store;
    private final SecureStore secureStore;

    Schedule(Context context) {
        this.context = context;
        alarms = context.getSystemService(AlarmManager.class);
        store = context.getSharedPreferences("schedule", Context.MODE_PRIVATE);
        secureStore = new SecureStore(context);
    }

    boolean isEnabled() {
        return store.getBoolean(ENABLED, false);
    }

    void setEnabled(boolean enabled) {
        store.edit().putBoolean(ENABLED, enabled).apply();
        arm();
    }

    boolean isExact() {
        return Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarms.canScheduleExactAlarms();
    }

    void replace(JSONArray wakeUps) {
        for (WakeUp wakeUp : read()) alarms.cancel(createAlarm(wakeUp));
        secureStore.write(WAKE_UPS, wakeUps.toString());
        arm();
    }

    void arm() {
        for (WakeUp wakeUp : read()) {
            PendingIntent alarm = createAlarm(wakeUp);
            if (!isEnabled() || isStarted(wakeUp) || wakeUp.opensAt() < System.currentTimeMillis() - LATEST_START) alarms.cancel(alarm);
            else if (isExact()) alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, wakeUp.wakeAt(), alarm);
            else alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, wakeUp.wakeAt(), alarm);
        }
    }

    boolean start(WakeUp wakeUp) {
        if (!isEnabled() || isStarted(wakeUp)) return false;
        store.edit().putLong(STARTED + wakeUp.planId(), wakeUp.opensAt()).apply();
        return true;
    }

    private boolean isStarted(WakeUp wakeUp) {
        return store.getLong(STARTED + wakeUp.planId(), 0) == wakeUp.opensAt();
    }

    private List<WakeUp> read() {
        List<WakeUp> wakeUps = new ArrayList<>();
        String json = secureStore.read(WAKE_UPS);
        if (json == null) return wakeUps;
        try {
            JSONArray saved = new JSONArray(json);
            for (int index = 0; index < saved.length(); index += 1) wakeUps.add(WakeUp.from(saved.getJSONObject(index)));
        } catch (JSONException error) {
            secureStore.remove(WAKE_UPS);
        }
        return wakeUps;
    }

    private PendingIntent createAlarm(WakeUp wakeUp) {
        Intent intent = wakeUp.write(new Intent(context, WakeUpReceiver.class)).setData(Uri.fromParts("plan", wakeUp.planId(), null));
        return PendingIntent.getBroadcast(context, 0, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
