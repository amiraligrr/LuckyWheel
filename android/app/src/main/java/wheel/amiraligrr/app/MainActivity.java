package wheel.amiraligrr.app;

import android.content.Intent;
import android.os.Bundle;

import com.amiraligrr.arion.ARIONIdentity;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(SystemUiPlugin.class);
        registerPlugin(TapsellBannerPlugin.class);
        registerPlugin(ArionPlugin.class);
        super.onCreate(savedInstanceState);
        ARIONIdentity.handleRedirect(getIntent());
    }

    @Override
    public void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        ARIONIdentity.handleRedirect(intent);
    }
}
