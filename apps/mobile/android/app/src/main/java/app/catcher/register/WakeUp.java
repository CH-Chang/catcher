package app.catcher.register;

import android.content.Intent;
import org.json.JSONException;
import org.json.JSONObject;

record WakeUp(String planId, String name, long wakeAt, long opensAt) {
    static WakeUp from(JSONObject saved) throws JSONException {
        return new WakeUp(saved.getString("planId"), saved.getString("name"), saved.getLong("wakeAt"), saved.getLong("opensAt"));
    }

    static WakeUp from(Intent intent) {
        return new WakeUp(
            intent.getStringExtra("planId"),
            intent.getStringExtra("name"),
            intent.getLongExtra("wakeAt", 0),
            intent.getLongExtra("opensAt", 0)
        );
    }

    Intent write(Intent intent) {
        return intent.putExtra("planId", planId).putExtra("name", name).putExtra("wakeAt", wakeAt).putExtra("opensAt", opensAt);
    }
}
