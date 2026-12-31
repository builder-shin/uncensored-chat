package com.buildershin.keepalive

import android.content.Intent
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class KeepAliveModule : Module() {
  private val context get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("KeepAlive")

    Function("start") {
      // 보내기는 앱이 앞에 있을 때만 누르므로 일반 startService로 충분하다.
      // startForegroundService는 바로 중지했을 때 앱이 죽을 수 있다.
      // 시스템이 거절해도 채팅은 계속되어야 한다.
      runCatching { context.startService(Intent(context, KeepAliveService::class.java)) }
      Unit
    }

    Function("stop") {
      context.stopService(Intent(context, KeepAliveService::class.java))
      Unit
    }
  }
}
