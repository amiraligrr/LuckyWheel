package wheel.amiraligrr.app;

import android.app.Activity;
import android.graphics.Color;
import android.view.Window;

import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Keeps the Android system bar area in sync with the in-app theme. Capacitor 8
 * insets the WebView on Android 15+ and paints the window background behind the
 * bars, so the legacy status-bar color API is a no-op there. This plugin sets
 * the decor background and both icon appearances directly.
 */
@CapacitorPlugin(name = "SystemUi")
public class SystemUiPlugin extends Plugin {

    @PluginMethod
    public void setColors(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Activity is not available", "activity_unavailable");
            return;
        }
        String background = call.getString("background", "#090B14");
        boolean darkIcons = Boolean.TRUE.equals(call.getBoolean("darkIcons", false));
        final int color;
        try {
            color = Color.parseColor(background);
        } catch (IllegalArgumentException error) {
            call.reject("Invalid background color", "validation_error");
            return;
        }
        activity.runOnUiThread(() -> {
            Window window = activity.getWindow();
            window.getDecorView().setBackgroundColor(color);
            WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(window, window.getDecorView());
            controller.setAppearanceLightStatusBars(darkIcons);
            controller.setAppearanceLightNavigationBars(darkIcons);
        });
        call.resolve();
    }
}
