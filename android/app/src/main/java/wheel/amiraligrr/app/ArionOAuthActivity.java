package wheel.amiraligrr.app;

import android.content.Intent;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.webkit.CookieManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.ProgressBar;
import android.widget.TextView;

import androidx.appcompat.app.AppCompatActivity;

import com.amiraligrr.arion.ARIONIdentity;

/**
 * In-app OAuth WebView for Login with ARION. Some browsers do not hand
 * custom-scheme redirects back to the app, so the authorization flow is
 * completed here and forwarded to the official SDK via handleRedirect().
 */
public class ArionOAuthActivity extends AppCompatActivity {
    public static final String EXTRA_URL = "url";
    private static final String CALLBACK_PREFIX = "arion-wheel.amiraligrr.app://oauth/callback";
    private static final String ARION_HOST = "arion.amiraligrr.ir";

    private WebView webView;
    private ProgressBar progressBar;
    private boolean completed = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_arion_oauth);

        webView = findViewById(R.id.oauth_webview);
        progressBar = findViewById(R.id.oauth_progress);
        TextView close = findViewById(R.id.oauth_close);
        close.setOnClickListener(v -> cancelLogin());

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setSupportZoom(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        if (BuildConfig.DEBUG) {
            WebView.setWebContentsDebuggingEnabled(true);
        }
        CookieManager cookies = CookieManager.getInstance();
        cookies.setAcceptCookie(true);
        cookies.setAcceptThirdPartyCookies(webView, true);

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onProgressChanged(WebView view, int newProgress) {
                if (progressBar == null) return;
                progressBar.setProgress(newProgress);
                progressBar.setVisibility(newProgress >= 100 ? View.GONE : View.VISIBLE);
            }
        });
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return handleUrl(request.getUrl().toString());
            }

            @Override
            @SuppressWarnings("deprecation")
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return handleUrl(url);
            }

            @Override
            public void onPageStarted(WebView view, String url, Bitmap favicon) {
                if (url != null && url.startsWith(CALLBACK_PREFIX)) {
                    completeWithCallback(url);
                }
            }
        });

        String url = getIntent().getStringExtra(EXTRA_URL);
        if (url == null || url.trim().isEmpty()) {
            cancelLogin();
            return;
        }
        webView.loadUrl(url);
    }

    private boolean handleUrl(String url) {
        if (url == null) return true;
        if (url.startsWith(CALLBACK_PREFIX)) {
            completeWithCallback(url);
            return true;
        }
        Uri uri = Uri.parse(url);
        String scheme = uri.getScheme();
        String host = uri.getHost();
        if ("https".equalsIgnoreCase(scheme) || "http".equalsIgnoreCase(scheme)) {
            if (host != null && (host.equalsIgnoreCase(ARION_HOST) || host.toLowerCase().endsWith("." + ARION_HOST))) {
                return false;
            }
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, uri));
            } catch (Throwable ignored) {
                // Ignore external links when no browser is available.
            }
            return true;
        }
        return true;
    }

    private void completeWithCallback(String url) {
        if (completed) return;
        completed = true;
        Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
        ARIONIdentity.handleRedirect(intent);
        finish();
    }

    private void cancelLogin() {
        if (!completed) {
            completed = true;
            ARIONIdentity.cancelLogin("Login was cancelled.");
        }
        finish();
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
            return;
        }
        cancelLogin();
    }

    @Override
    protected void onDestroy() {
        if (!completed && isFinishing()) {
            ARIONIdentity.cancelLogin("Login was cancelled.");
        }
        if (webView != null) {
            webView.stopLoading();
            webView.setWebViewClient(new WebViewClient());
            webView.loadUrl("about:blank");
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
