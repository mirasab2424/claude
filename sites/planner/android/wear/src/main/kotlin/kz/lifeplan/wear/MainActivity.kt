package kz.lifeplan.wear

import android.Manifest
import android.content.Context
import android.content.Intent
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts.RequestPermission
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.core.net.toUri
import kz.lifeplan.wear.ui.PlannerApp
import kz.lifeplan.wear.ui.PlannerTheme

/** Куда открыть приложение: с плитки, циферблата или из уведомления. */
data class OpenRequest(val action: String, val taskId: String?)

class MainActivity : ComponentActivity() {
    private var request by mutableStateOf<OpenRequest?>(null)
    private val askNotifications = registerForActivityResult(RequestPermission()) {}

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        // После поворота или восстановления то же намерение второй раз не выполняем.
        if (savedInstanceState == null) {
            read(intent)
            // Голосовой ввод окном разрешения не перебиваем: спросим при обычном открытии.
            if (request?.action != ACTION_VOICE) askNotifications.launch(Manifest.permission.POST_NOTIFICATIONS)
        }
        setContent {
            PlannerTheme { PlannerApp(planner.repo, request, onRequestHandled = { request = null }) }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        read(intent)
    }

    override fun onStart() {
        super.onStart()
        planner.syncNow()
    }

    private fun read(intent: Intent) {
        request = intent.getStringExtra(EXTRA_ACTION)?.let { OpenRequest(it, intent.getStringExtra(EXTRA_TASK)) }
    }

    companion object {
        const val EXTRA_ACTION = "action"
        const val EXTRA_TASK = "task"
        const val ACTION_TODAY = "today"
        const val ACTION_VOICE = "voice"
        const val ACTION_TASK = "task"
        const val ACTION_TIMER = "timer"

        fun today(context: Context) = open(context, ACTION_TODAY)
        fun voice(context: Context) = open(context, ACTION_VOICE)
        fun timer(context: Context) = open(context, ACTION_TIMER)
        fun task(context: Context, taskId: String) = open(context, ACTION_TASK, taskId)

        private fun open(context: Context, action: String, taskId: String? = null) =
            Intent(context, MainActivity::class.java)
                .setData("lifeplan://open/$action/${taskId.orEmpty()}".toUri())
                .putExtra(EXTRA_ACTION, action)
                .putExtra(EXTRA_TASK, taskId)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    }
}
