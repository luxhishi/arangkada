package expo.modules.foregroundaudio

import android.content.Context
import android.content.Intent
import android.os.PowerManager
import android.provider.Settings
import androidx.core.content.ContextCompat
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class ForegroundAudioModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("ForegroundAudio")

    AsyncFunction("start") { title: String, body: String ->
      val intent = Intent(context, MicForegroundService::class.java)
        .putExtra(MicForegroundService.EXTRA_TITLE, title)
        .putExtra(MicForegroundService.EXTRA_BODY, body)
      ContextCompat.startForegroundService(context, intent)
    }

    AsyncFunction("stop") {
      context.stopService(Intent(context, MicForegroundService::class.java))
    }

    Function("isIgnoringBatteryOptimizations") {
      val pm = context.getSystemService(PowerManager::class.java)
      pm.isIgnoringBatteryOptimizations(context.packageName)
    }

    Function("openBatteryOptimizationSettings") {
      val intent = Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      context.startActivity(intent)
    }
  }
}
