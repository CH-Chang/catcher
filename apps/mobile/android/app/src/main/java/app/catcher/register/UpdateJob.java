package app.catcher.register;

import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import java.io.IOException;

public class UpdateJob extends JobService {

    private static final int ID = 1;
    private static final long DAY = 24 * 60 * 60_000;

    static void schedule(Context context) {
        JobScheduler jobs = context.getSystemService(JobScheduler.class);
        if (jobs.getPendingJob(ID) != null) return;
        jobs.schedule(
            new JobInfo.Builder(ID, new ComponentName(context, UpdateJob.class))
                .setPeriodic(DAY)
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .setPersisted(true)
                .build()
        );
    }

    @Override
    public boolean onStartJob(JobParameters parameters) {
        AppUpdates.worker.execute(() -> jobFinished(parameters, !check()));
        return true;
    }

    private boolean check() {
        AppUpdates updates = new AppUpdates(this);
        try {
            Release release = updates.find();
            if (release != null && updates.claimNotice(release)) new Notices(this).showUpdate(release.version());
            return true;
        } catch (IOException error) {
            return false;
        }
    }

    @Override
    public boolean onStopJob(JobParameters parameters) {
        return true;
    }
}
