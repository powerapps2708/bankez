package com.bankez.unity

import android.widget.FrameLayout
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.SimpleViewManager
import com.facebook.react.uimanager.ThemedReactContext

/** Native view hosting UnityPlayer when unityLibrary is exported. */
class BankezUnityViewManager(private val reactContext: ReactApplicationContext) :
    SimpleViewManager<FrameLayout>() {

    override fun getName(): String = "BankezUnityView"

    override fun createViewInstance(reactContext: ThemedReactContext): FrameLayout {
        val container = FrameLayout(reactContext)
        UnityPlayerHolder.attachPlayer(container, this.reactContext)
        return container
    }

    override fun onDropViewInstance(view: FrameLayout) {
        UnityPlayerHolder.detachPlayer(view)
        super.onDropViewInstance(view)
    }
}
