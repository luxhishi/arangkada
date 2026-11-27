package expo.modules.foregroundaudio

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat

/**
 * Keeps the process alive with a `microphone` foreground service while the radio is joined,
 * so LiveKit keeps sending and receiving audio with the screen locked.
 * Android 14+ only allows starting this while the app is in the foreground and RECORD_AUDIO is granted.
 */
class MicForegroundService : Service() {
  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    val title = intent?.getStringExtra(EXTRA_TITLE) ?: "Radio on"
    val body = intent?.getStringExtra(EXTRA_BODY) ?: "Team radio is connected"
    ensureChannel()

    val launch = packageManager.getLaunchIntentForPackage(packageName)
    val contentIntent = launch?.let {
      PendingIntent.getActivity(
        this, 0, it, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
      )
    }

    val notification = NotificationCompat.Builder(this, CHANNEL_ID)
      .setContentTitle(title)
      .setContentText(body)
      .setSmallIcon(smallIcon())
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setCategory(NotificationCompat.CATEGORY_SERVICE)
      .setContentIntent(contentIntent)
      .build()

    val type = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE
    } else {
      0
    }
    ServiceCompat.startForeground(this, NOTIFICATION_ID, notification, type)
    return START_NOT_STICKY
  }

  private fun ensureChannel() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val manager = getSystemService(NotificationManager::class.java)
    if (manager.getNotificationChannel(CHANNEL_ID) == null) {
      val channel = NotificationChannel(CHANNEL_ID, "Team radio", NotificationManager.IMPORTANCE_LOW)
      channel.description = "Shown while you are connected to a cruise radio"
      manager.createNotificationChannel(channel)
    }
  }

  private fun smallIcon(): Int {
    val custom = resources.getIdentifier("notification_icon", "drawable", packageName)
    return if (custom != 0) custom else applicationInfo.icon
  }

  companion object {
    const val CHANNEL_ID = "radio"
    const val NOTIFICATION_ID = 4107
    const val EXTRA_TITLE = "title"
    const val EXTRA_BODY = "body"
  }
}
