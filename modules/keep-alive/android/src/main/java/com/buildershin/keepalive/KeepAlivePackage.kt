package com.buildershin.keepalive

import android.app.Application
import android.content.Context
import com.facebook.react.modules.network.OkHttpClientProvider
import expo.modules.core.interfaces.ApplicationLifecycleListener
import expo.modules.core.interfaces.Package
import java.util.concurrent.TimeUnit
import okhttp3.ConnectionPool

/** 앱이 시작될 때, expo/fetch가 연결을 만들기 전에 통신 규칙을 정한다. */
class KeepAlivePackage : Package {
  override fun createApplicationLifecycleListeners(context: Context) = listOf(object : ApplicationLifecycleListener {
    override fun onCreate(application: Application) {
      OkHttpClientProvider.setOkHttpClientFactory {
        OkHttpClientProvider.createClientBuilder(application)
          // 기본값은 무제한이라 조용히 죽은 연결을 영원히 기다린다. 읽기는 오래 생각하는 모델에 맞춰 넉넉히 둔다.
          .connectTimeout(30, TimeUnit.SECONDS)
          .writeTimeout(60, TimeUnit.SECONDS)
          .readTimeout(5, TimeUnit.MINUTES)
          // 요금이 두 번 나가지 않게 408과 503에서 같은 요청을 저절로 다시 보내지 못하게 한다.
          // 재시도를 끄면 쉬는 동안 서버가 닫은 연결에서 바로 실패하므로 연결은 요청마다 새로 맺는다.
          .retryOnConnectionFailure(false)
          .connectionPool(ConnectionPool(0, 1, TimeUnit.SECONDS))
          .addNetworkInterceptor { chain ->
            val response = chain.proceed(chain.request())
            if (response.code == 503) response.newBuilder().removeHeader("Retry-After").build() else response
          }
          .build()
      }
    }
  })
}
