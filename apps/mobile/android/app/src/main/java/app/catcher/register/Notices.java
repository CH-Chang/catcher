package app.catcher.register;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.net.Uri;
import android.util.Base64;
import androidx.core.app.NotificationCompat;
import androidx.core.app.RemoteInput;
import com.getcapacitor.JSObject;

final class Notices {

    static final int PROGRESS = 1;
    static final String CODE = "code";
    private static final int RESULT = 2;
    private static final int CODE_REQUEST = 3;
    private static final int UPDATE = 4;
    private static final String PROGRESS_CHANNEL = "progress";
    private static final String REGISTRATION_CHANNEL = "registration";
    private static final String UPDATE_CHANNEL = "update";

    private final Context context;
    private final NotificationManager manager;

    Notices(Context context) {
        this.context = context;
        manager = context.getSystemService(NotificationManager.class);
        manager.createNotificationChannel(new NotificationChannel(REGISTRATION_CHANNEL, "登錄通知", NotificationManager.IMPORTANCE_HIGH));
        manager.createNotificationChannel(new NotificationChannel(PROGRESS_CHANNEL, "背景登錄", NotificationManager.IMPORTANCE_LOW));
        manager.createNotificationChannel(new NotificationChannel(UPDATE_CHANNEL, "更新通知", NotificationManager.IMPORTANCE_DEFAULT));
    }

    Notification createProgress(String name) {
        return create(PROGRESS_CHANNEL, "背景登錄中", name, null).setOngoing(true).build();
    }

    void show(String title, String body, String planId) {
        manager.notify(planId, RESULT, create(REGISTRATION_CHANNEL, title, body, planId).setAutoCancel(true).build());
    }

    void showUpdate(String version) {
        manager.notify(UPDATE, create(UPDATE_CHANNEL, "CATCHER v" + version + " 可以更新", "點這裡下載並安裝。", null).setAutoCancel(true).build());
    }

    void askCode(JSObject request) {
        String planId = request.getString("planId");
        byte[] image = Base64.decode(request.getString("image", ""), Base64.DEFAULT);
        Bitmap picture = BitmapFactory.decodeByteArray(image, 0, image.length);
        Intent reply = new Intent(context, RegistrationService.class)
            .setAction(RegistrationService.ANSWER)
            .setData(Uri.fromParts("plan", planId, null))
            .putExtra("planId", planId);
        PendingIntent answer = PendingIntent.getService(context, 0, reply, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_MUTABLE);
        NotificationCompat.Action action = new NotificationCompat.Action.Builder(0, "輸入驗證碼", answer)
            .addRemoteInput(new RemoteInput.Builder(CODE).setLabel(request.getString("hint")).build())
            .build();
        manager.notify(
            planId,
            CODE_REQUEST,
            create(REGISTRATION_CHANNEL, request.getString("title"), request.getString("body"), planId)
                .setStyle(new NotificationCompat.BigPictureStyle().bigPicture(picture))
                .setLargeIcon(picture)
                .addAction(action)
                .build()
        );
    }

    void confirmCode(String planId, String name) {
        manager.notify(planId, CODE_REQUEST, create(REGISTRATION_CHANNEL, "已收到驗證碼", name, planId).setSilent(true).build());
    }

    void clearCode(String planId) {
        manager.cancel(planId, CODE_REQUEST);
    }

    private NotificationCompat.Builder create(String channel, String title, String body, String planId) {
        Intent open = new Intent(context, MainActivity.class);
        if (planId != null) open.setData(Uri.fromParts("plan", planId, null)).putExtra("planId", planId);
        return new NotificationCompat.Builder(context, channel)
            .setSmallIcon(R.drawable.ic_notification)
            .setColor(context.getColor(R.color.accent))
            .setContentTitle(title)
            .setContentText(body)
            .setContentIntent(
                PendingIntent.getActivity(context, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE)
            );
    }
}
