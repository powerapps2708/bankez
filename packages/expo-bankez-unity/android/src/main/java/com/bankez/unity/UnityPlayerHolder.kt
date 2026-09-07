package com.bankez.unity

import android.app.Activity
import android.graphics.Color
import android.os.Build
import android.view.SurfaceView
import android.view.View
import android.view.ViewGroup
import android.widget.FrameLayout
import com.facebook.react.bridge.ReactApplicationContext
import java.io.File
import java.lang.reflect.Proxy

/**
 * Single UnityPlayer for the process. Reparented into the RN view so orientation
 * remounts do not destroy the player (Unity cannot reliably re-init after destroy).
 */
object UnityPlayerHolder {
    private const val BRIDGE_OBJECT = "BankezBridge"
    private const val BRIDGE_METHOD = "OnMessageFromReactNative"

    private var linked: Boolean? = null
    private var playerClass: Class<*>? = null
    private var activePlayer: Any? = null
    private var reactContext: ReactApplicationContext? = null

    fun isLinked(): Boolean {
        if (linked != null) return linked == true
        linked = try {
            Class.forName("com.unity3d.player.UnityPlayer")
            true
        } catch (_: ClassNotFoundException) {
            false
        }
        return linked == true
    }

    fun isRuntimeCompatible(context: ReactApplicationContext): Boolean {
        if (!isLinked()) return false
        val nativeDir = context.applicationInfo.nativeLibraryDir
        if (!nativeDir.isNullOrEmpty() && File(nativeDir, "libmain.so").exists()) return true
        for (abi in Build.SUPPORTED_ABIS.orEmpty()) {
            if (File(nativeDir, "$abi/libmain.so").exists()) return true
        }
        return isLinked()
    }

    fun attachPlayer(container: FrameLayout, context: ReactApplicationContext) {
        reactContext = context
        container.setBackgroundColor(Color.TRANSPARENT)
        if (!isLinked()) {
            android.util.Log.e("BankezUnity", "UnityPlayer class missing")
            return
        }

        try {
            if (activePlayer != null) {
                reparent(container)
                resumePlayer()
                punchSurfaceLater(container)
                android.util.Log.i("BankezUnity", "UnityPlayer reparented")
                return
            }

            val clazz = Class.forName("com.unity3d.player.UnityPlayer")
            playerClass = clazz
            val activity: Activity? = context.currentActivity
            if (activity == null) {
                android.util.Log.e("BankezUnity", "No current Activity — cannot construct UnityPlayer")
                return
            }

            val lifecycleClass = Class.forName("com.unity3d.player.IUnityPlayerLifecycleEvents")
            val listener = Proxy.newProxyInstance(
                lifecycleClass.classLoader,
                arrayOf(lifecycleClass),
            ) { _, _, _ -> null }

            val player = clazz
                .getConstructor(android.content.Context::class.java, lifecycleClass)
                .newInstance(activity, listener)

            activePlayer = player
            val view = player as View
            container.addView(
                view,
                FrameLayout.LayoutParams(
                    FrameLayout.LayoutParams.MATCH_PARENT,
                    FrameLayout.LayoutParams.MATCH_PARENT,
                ),
            )
            view.requestFocus()
            resumePlayer()
            punchSurfaceLater(container)
            android.util.Log.i("BankezUnity", "UnityPlayer created and attached")
        } catch (ex: Exception) {
            android.util.Log.e("BankezUnity", "Failed to attach UnityPlayer", ex)
        }
    }

    fun detachPlayer(container: FrameLayout) {
        pausePlayer()
        val view = activePlayer as? View ?: return
        if (view.parent === container) {
            container.removeView(view)
        }
    }

    fun pausePlayer() {
        val player = activePlayer ?: return
        val clazz = playerClass ?: return
        runCatching { clazz.getMethod("onPause").invoke(player) }
        runCatching { clazz.getMethod("windowFocusChanged", Boolean::class.javaPrimitiveType).invoke(player, false) }
    }

    fun resumePlayer() {
        val player = activePlayer ?: return
        val clazz = playerClass ?: return
        runCatching { clazz.getMethod("onStart").invoke(player) }
        runCatching { clazz.getMethod("onResume").invoke(player) }
        runCatching { clazz.getMethod("windowFocusChanged", Boolean::class.javaPrimitiveType).invoke(player, true) }
        val view = player as? View
        view?.requestFocus()
        if (view != null) punchSurface(view)
    }

    fun postMessage(json: String) {
        if (activePlayer == null) {
            android.util.Log.w("BankezUnity", "postMessage before player: $json")
            return
        }
        try {
            val clazz = Class.forName("com.unity3d.player.UnityPlayer")
            clazz.getMethod("UnitySendMessage", String::class.java, String::class.java, String::class.java)
                .invoke(null, BRIDGE_OBJECT, BRIDGE_METHOD, json)
        } catch (ex: Exception) {
            android.util.Log.e("BankezUnity", "UnitySendMessage failed", ex)
        }
    }

    @JvmStatic
    fun sendMessageToReactNative(json: String) {
        val ctx = reactContext ?: return
        BankezUnityModule.emitToReactNative(ctx, json)
    }

    private fun reparent(container: FrameLayout) {
        val view = activePlayer as? View ?: return
        val parent = view.parent as? ViewGroup
        if (parent === container) return
        parent?.removeView(view)
        container.addView(
            view,
            FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT,
            ),
        )
    }

    private fun punchSurfaceLater(root: View) {
        root.post { punchSurface(root) }
        root.postDelayed({ punchSurface(root) }, 250)
        root.postDelayed({ punchSurface(root) }, 800)
    }

    private fun punchSurface(view: View) {
        if (view is SurfaceView) {
            try {
                view.setZOrderMediaOverlay(true)
                view.setBackgroundColor(Color.TRANSPARENT)
            } catch (ex: Exception) {
                android.util.Log.w("BankezUnity", "SurfaceView z-order failed", ex)
            }
        }
        if (view is ViewGroup) {
            for (i in 0 until view.childCount) {
                punchSurface(view.getChildAt(i))
            }
        }
    }
}
