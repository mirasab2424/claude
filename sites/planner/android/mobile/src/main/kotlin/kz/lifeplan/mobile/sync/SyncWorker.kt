package kz.lifeplan.mobile.sync

import android.content.Context
import androidx.work.BackoffPolicy
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import kz.lifeplan.mobile.PlannerApp
import java.time.Duration

/** Синхронизация, когда есть сеть. Без сети система подождёт и запустит сама. */
class SyncWorker(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {
    override suspend fun doWork(): Result {
        val app = PlannerApp.of(applicationContext)
        app.store.load()
        return if (app.sync.sync() || runAttemptCount >= 5) Result.success() else Result.retry()
    }

    companion object {
        private val online = Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()

        /** Две секунды собирают подряд идущие правки в один запрос: у хостинга есть дневной лимит. */
        fun soon(context: Context, delay: Duration = Duration.ofSeconds(2)) {
            val work = OneTimeWorkRequestBuilder<SyncWorker>().setConstraints(online).setInitialDelay(delay)
                .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, Duration.ofSeconds(30)).build()
            WorkManager.getInstance(context).enqueueUniqueWork("sync", ExistingWorkPolicy.REPLACE, work)
        }

        /** Правки с сайта должны дойти до напоминаний, даже если приложение не открывали. */
        fun periodic(context: Context) {
            val work = PeriodicWorkRequestBuilder<SyncWorker>(Duration.ofHours(1)).setConstraints(online).build()
            WorkManager.getInstance(context).enqueueUniquePeriodicWork("sync-hourly", ExistingPeriodicWorkPolicy.UPDATE, work)
        }
    }
}
