package com.bankez.unity

import android.content.pm.ActivityInfo
import com.facebook.react.bridge.LifecycleEventListener
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.modules.core.DeviceEventManagerModule

/**
 * RN ↔ Unity bridge. When unityLibrary is linked, [UnityPlayerHolder] drives the player.
 */
class BankezUnityModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext), LifecycleEventListener {

    init {
        reactContext.addLifecycleEventListener(this)
    }

    override fun getName(): String = "BankezUnity"

    override fun onHostResume() {
        UnityPlayerHolder.resumePlayer()
    }

    override fun onHostPause() {
        UnityPlayerHolder.pausePlayer()
    }

    override fun onHostDestroy() {
        // Keep UnityPlayer alive across RN remounts (orientation). Destroy blanks the surface.
    }

    @ReactMethod(isBlockingSynchronousMethod = true)
    fun isAvailableSync(): Boolean = UnityPlayerHolder.isRuntimeCompatible(reactApplicationContext)

    @ReactMethod
    fun isAvailable(promise: Promise) {
        promise.resolve(UnityPlayerHolder.isRuntimeCompatible(reactApplicationContext))
    }

    @ReactMethod
    fun postMessage(json: String) {
        UnityPlayerHolder.postMessage(json)
    }

    @ReactMethod
    fun lockOrientation(mode: String) {
        val activity = getCurrentActivity() ?: return
        activity.runOnUiThread {
            activity.requestedOrientation =
                if (mode == "landscape") ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
                else ActivityInfo.SCREEN_ORIENTATION_PORTRAIT
        }
    }

    companion object {
        fun emitToReactNative(context: ReactApplicationContext, json: String) {
            context
                .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                .emit("BankezUnityMessage", json)
        }
    }
}
