package kz.lifeplan.wear.ui

import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.produceState
import androidx.compose.ui.res.stringResource
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.repeatOnLifecycle
import androidx.navigation.NavHostController
import androidx.wear.compose.material3.AppScaffold
import androidx.wear.compose.navigation.SwipeDismissableNavHost
import androidx.wear.compose.navigation.composable
import androidx.wear.compose.navigation.rememberSwipeDismissableNavController
import java.time.Instant
import java.time.LocalDate
import kotlinx.coroutines.delay
import kz.lifeplan.shared.watch.AddCommentOp
import kz.lifeplan.wear.MainActivity
import kz.lifeplan.wear.OpenRequest
import kz.lifeplan.wear.R
import kz.lifeplan.wear.data.Repo
import kz.lifeplan.wear.voice.ParsedPhrase
import kz.lifeplan.wear.voice.rememberVoiceInput

private const val TODAY = "today"
private const val TIMER = "timer"

@Composable
fun PlannerApp(
    repo: Repo,
    request: OpenRequest?,
    onRequestHandled: () -> Unit,
    nav: NavHostController = rememberSwipeDismissableNavController(),
) {
    val state by repo.state.collectAsStateWithLifecycle()
    val today = rememberToday(repo)
    val addPrompt = stringResource(R.string.voice_prompt)

    val addVoice = rememberVoiceInput { text ->
        val now = Instant.ofEpochMilli(repo.now()).atZone(repo.zone()).toLocalDateTime()
        val id = repo.addTask(ParsedPhrase.parse(text, now, state.areas))
        nav.navigate("added/$id")
    }

    LaunchedEffect(request) {
        when (request?.action) {
            null -> return@LaunchedEffect
            MainActivity.ACTION_VOICE -> addVoice.ask(addPrompt)
            else -> {
                nav.popBackStack(TODAY, inclusive = false)
                if (request.action == MainActivity.ACTION_TASK && request.taskId != null) nav.navigate("task/${request.taskId}")
                if (request.action == MainActivity.ACTION_TIMER) nav.navigate(TIMER)
            }
        }
        onRequestHandled()
    }

    AppScaffold {
        SwipeDismissableNavHost(nav, startDestination = TODAY) {
            composable(TODAY) {
                TodayScreen(
                    state = state,
                    today = today,
                    zone = repo.zone(),
                    now = repo::now,
                    onToggle = repo::toggleDone,
                    onOpen = { nav.navigate("task/$it") },
                    onTimer = { nav.navigate(TIMER) },
                    onVoice = { addVoice.ask(addPrompt) },
                    onType = { addVoice.type(addPrompt) },
                )
            }
            composable("task/{id}") { entry ->
                val id = entry.arguments?.getString("id").orEmpty()
                val notePrompt = stringResource(R.string.note_prompt)
                val commentPrompt = stringResource(R.string.comment_prompt)
                val note = rememberVoiceInput { repo.addNote(id, it) }
                val comment = rememberVoiceInput { repo.addComment(id, it) }
                TaskScreen(
                    task = state.task(id),
                    areas = state.areas,
                    timer = state.timer,
                    today = today,
                    commentSaved = state.pending.any { it is AddCommentOp && it.taskId == id },
                    onToggle = { repo.toggleDone(id) },
                    onTimer = {
                        repo.startTimer(id)
                        nav.navigate(TIMER)
                    },
                    onNote = { note.ask(notePrompt) },
                    onComment = { comment.ask(commentPrompt) },
                    onMove = { date ->
                        repo.moveTo(id, date)
                        nav.popBackStack()
                    },
                )
            }
            composable("added/{id}") { entry ->
                val id = entry.arguments?.getString("id").orEmpty()
                AddedScreen(
                    task = state.task(id),
                    today = today,
                    onUndo = {
                        repo.undoAdd(id)
                        nav.popBackStack()
                    },
                    onTomorrow = {
                        repo.moveTo(id, today.plusDays(1))
                        nav.popBackStack()
                    },
                    onTimeout = { nav.popBackStack(TODAY, inclusive = false) },
                )
            }
            composable(TIMER) {
                TimerScreen(
                    timer = state.timer,
                    now = repo::now,
                    onPause = repo::pauseTimer,
                    onResume = { state.timer?.let { repo.startTimer(it.taskId) } },
                    onStop = {
                        repo.stopTimer()
                        nav.popBackStack()
                    },
                    onDone = {
                        val id = state.timer?.taskId
                        if (id != null) {
                            repo.toggleDone(id)
                            // Сразу к задаче: там можно надиктовать вывод, пока он свежий.
                            nav.popBackStack(TODAY, inclusive = false)
                            nav.navigate("task/$id")
                        }
                    },
                )
            }
        }
    }
}

/** Дата, которая сама сменится в полночь, если список открыт. */
@Composable
private fun rememberToday(repo: Repo): LocalDate {
    val lifecycle = LocalLifecycleOwner.current.lifecycle
    val today by produceState(repo.today(), repo) {
        lifecycle.repeatOnLifecycle(Lifecycle.State.STARTED) {
            while (true) {
                value = repo.today()
                delay(30_000)
            }
        }
    }
    return today
}
