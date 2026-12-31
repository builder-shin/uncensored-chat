package com.buildershin.keepalive

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.PowerManager
import android.os.Process

/** 답변을 받는 동안 앱이 뒤로 가거나 화면이 꺼져도 멈추지 않게 한다. */
class KeepAliveService : Service() {
  private var wakeLock: PowerManager.WakeLock? = null

  override fun onBind(intent: Intent?) = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    try {
      if (Build.VERSION.SDK_INT >= 29) startForeground(1, notification(), ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC)
      else startForeground(1, notification())
      if (wakeLock == null) {
        wakeLock = getSystemService(PowerManager::class.java)
          .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "uncensoredchat:answer")
          .apply { acquire(30 * 60 * 1000L) }
      }
    } catch (e: RuntimeException) {
      // 시스템이 포그라운드 전환을 거절하면 백그라운드 유지 없이 계속한다.
      stopSelf()
    }
    return START_NOT_STICKY
  }

  // Android 15부터 dataSync 서비스는 하루 6시간이 지나면 스스로 멈춰야 한다.
  override fun onTimeout(startId: Int, fgsType: Int) = stopSelf()

  // 최근 앱에서 밀어 닫으면 요청도 끊는다. 서비스만 멈추면 프로세스가 남아 답변을 계속 받을 수 있다.
  // 받은 부분은 약 1초마다 저장되고, 다음 실행 때 중단됨으로 정리된다.
  override fun onTaskRemoved(rootIntent: Intent?) {
    stopSelf()
    Process.killProcess(Process.myPid())
  }

  override fun onDestroy() {
    wakeLock?.let { if (it.isHeld) it.release() }
    super.onDestroy()
  }

  private fun notification(): Notification {
    getSystemService(NotificationManager::class.java)
      .createNotificationChannel(NotificationChannel("answer", "답변 받는 중", NotificationManager.IMPORTANCE_LOW))
    val open = packageManager.getLaunchIntentForPackage(packageName)?.let {
      PendingIntent.getActivity(this, 0, it, PendingIntent.FLAG_IMMUTABLE)
    }
    return Notification.Builder(this, "answer")
      .setContentTitle("답변 받는 중")
      .setSmallIcon(android.R.drawable.stat_sys_download)
      .setContentIntent(open)
      .setOngoing(true)
      .build()
  }
}
