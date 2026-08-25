package com.bankez.unity

import android.widget.FrameLayout
import com.facebook.react.bridge.ReactApplicationContext

/**
 * Lazily loads UnityPlayer via reflection when unityLibrary AAR is present.
 * Keeps stub builds working without Unity export.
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

    fun attachPlayer(container: FrameLayout, context: ReactApplicationContext) {
        reactContext = context
        if (!isLinked()) return

        try {
            val clazz = Class.forName("com.unity3d.player.UnityPlayer")
            playerClass = clazz
            val constructor = clazz.getConstructor(android.content.Context::class.java)
            val player = constructor.newInstance(container.context)
            activePlayer = player

            val view = clazz.getMethod("getView").invoke(player) as android.view.View
            container.addView(
                view,
                FrameLayout.LayoutParams(
                    FrameLayout.LayoutParams.MATCH_PARENT,
                    FrameLayout.LayoutParams.MATCH_PARENT,
                ),
            )

            clazz.getMethod("windowFocusChanged", Boolean::class.javaPrimitiveType).invoke(player, true)
        } catch (ex: Exception) {
            android.util.Log.e("BankezUnity", "Failed to attach UnityPlayer", ex)
        }
    }

    fun detachPlayer(container: FrameLayout) {
        val player = activePlayer ?: return
        try {
            playerClass?.getMethod("quit")?.invoke(player)
        } catch (_: Exception) {
        }
        container.removeAllViews()
        activePlayer = null
    }

    fun postMessage(json: String) {
        if (!isLinked()) {
            android.util.Log.i("BankezUnity", "stub postMessage: $json")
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

    /** Called from Unity C# via AndroidJavaClass("com.bankez.unity.UnityBridge") */
    @JvmStatic
    fun sendMessageToReactNative(json: String) {
        val ctx = reactContext ?: return
        BankezUnityModule.emitToReactNative(ctx, json)
    }
}
