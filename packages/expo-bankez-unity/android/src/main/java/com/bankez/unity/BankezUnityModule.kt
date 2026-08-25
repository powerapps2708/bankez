package com.bankez.unity

import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.modules.core.DeviceEventManagerModule

/**
 * RN ↔ Unity bridge. When unityLibrary is linked, [UnityPlayerHolder] drives the player.
 */
class BankezUnityModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "BankezUnity"

    @ReactMethod(isBlockingSynchronousMethod = true)
    fun isAvailableSync(): Boolean = UnityPlayerHolder.isLinked()

    @ReactMethod
    fun isAvailable(promise: Promise) {
        promise.resolve(UnityPlayerHolder.isLinked())
    }

    @ReactMethod
    fun postMessage(json: String) {
        UnityPlayerHolder.postMessage(json)
    }

    companion object {
        fun emitToReactNative(context: ReactApplicationContext, json: String) {
            context
                .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                .emit("BankezUnityMessage", json)
        }
    }
}
