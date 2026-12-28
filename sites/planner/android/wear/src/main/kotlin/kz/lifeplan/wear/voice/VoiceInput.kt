package kz.lifeplan.wear.voice

import android.app.Activity
import android.app.RemoteInput
import android.content.ActivityNotFoundException
import android.content.Intent
import android.speech.RecognizerIntent
import androidx.activity.compose.ManagedActivityResultLauncher
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.ActivityResult
import androidx.activity.result.contract.ActivityResultContracts.StartActivityForResult
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.wear.input.RemoteInputIntentHelper

private const val KEY = "text"

/** Сразу слушает; если распознавания на часах нет, открывает обычный ввод с клавиатурой. */
class VoiceInput(
    private val speech: ManagedActivityResultLauncher<Intent, ActivityResult>,
    private val keyboard: ManagedActivityResultLauncher<Intent, ActivityResult>,
) {
    fun ask(prompt: String) {
        val listen = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE, "ru-RU")
            .putExtra(RecognizerIntent.EXTRA_PROMPT, prompt)
        try {
            speech.launch(listen)
        } catch (_: ActivityNotFoundException) {
            type(prompt)
        }
    }

    fun type(prompt: String) {
        val intent = RemoteInputIntentHelper.createActionRemoteInputIntent()
        RemoteInputIntentHelper.putRemoteInputsExtra(intent, listOf(RemoteInput.Builder(KEY).setLabel(prompt).build()))
        try {
            keyboard.launch(intent)
        } catch (_: ActivityNotFoundException) {
            // Ввести текст на этих часах нечем: экран просто остаётся как был.
        }
    }
}

@Composable
fun rememberVoiceInput(onText: (String) -> Unit): VoiceInput {
    val latest by rememberUpdatedState(onText)
    val speech = rememberLauncherForActivityResult(StartActivityForResult()) { result ->
        if (result.resultCode == Activity.RESULT_OK) {
            result.data?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)?.firstOrNull()
                ?.takeIf { it.isNotBlank() }?.let { latest(it) }
        }
    }
    val keyboard = rememberLauncherForActivityResult(StartActivityForResult()) { result ->
        result.data?.let(RemoteInput::getResultsFromIntent)?.getCharSequence(KEY)?.toString()
            ?.takeIf { it.isNotBlank() }?.let { latest(it) }
    }
    return remember(speech, keyboard) { VoiceInput(speech, keyboard) }
}
