package com.bankez.unity

import android.graphics.Color
import android.widget.FrameLayout
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.uimanager.ViewGroupManager

/** Native view hosting UnityPlayer when unityLibrary is exported. */
class BankezUnityViewManager(private val reactContext: ReactApplicationContext) :
    ViewGroupManager<FrameLayout>() {

    override fun getName(): String = "BankezUnityView"

    override fun createViewInstance(reactContext: ThemedReactContext): FrameLayout {
        val container = FrameLayout(reactContext)
        container.setBackgroundColor(Color.TRANSPARENT)
        container.clipChildren = false
        container.clipToPadding = false
        UnityPlayerHolder.attachPlayer(container, this.reactContext)
        return container
    }

    override fun onDropViewInstance(view: FrameLayout) {
        UnityPlayerHolder.detachPlayer(view)
        super.onDropViewInstance(view)
    }

    override fun needsCustomLayoutForChildren(): Boolean = true
}
