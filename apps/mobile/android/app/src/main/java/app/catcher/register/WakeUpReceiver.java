package app.catcher.register;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class WakeUpReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context context, Intent intent) {
        Schedule schedule = new Schedule(context);
        if (!intent.hasExtra("planId")) {
            schedule.arm();
            return;
        }
        WakeUp wakeUp = WakeUp.from(intent);
        if (!schedule.start(wakeUp)) return;
        try {
            context.startForegroundService(wakeUp.write(new Intent(context, RegistrationService.class)));
        } catch (IllegalStateException error) {
            new Notices(context).show(wakeUp.name() + "即將開放", "請開啟 CATCHER 完成登錄。", wakeUp.planId());
        }
    }
}
