package wheel.amiraligrr.app;

import android.app.Application;

import com.amiraligrr.arion.ARION;
import com.amiraligrr.arion.ARIONConfig;

/**
 * Initializes the ARION SDK once per process. Initialization is non-blocking and
 * safe when the device is offline; the app remains fully usable without ARION.
 */
public class LuckyWheelApp extends Application {
    @Override
    public void onCreate() {
        super.onCreate();
        ARION.initialize(
                this,
                BuildConfig.ARION_API_KEY,
                new ARIONConfig(BuildConfig.ARION_BASE_URL, BuildConfig.DEBUG)
        );
    }
}
