package com.bankez.unity

/** JNI entry point for Unity → React Native (matches BankezBridge.cs). */
class UnityBridge {
    companion object {
        @JvmStatic
        fun sendMessageToReactNative(json: String) {
            UnityPlayerHolder.sendMessageToReactNative(json)
        }
    }
}
