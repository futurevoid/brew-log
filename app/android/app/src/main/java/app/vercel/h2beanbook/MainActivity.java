package app.vercel.h2beanbook;

import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.webkit.WebView;
import androidx.core.splashscreen.SplashScreen;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

public class MainActivity extends BridgeActivity {

    // The splash stays up until the page has loaded (so there is no blank flash), but never longer than this.
    private static final long MAX_WAIT_MS = 3000;
    private static final long PAINT_DELAY_MS = 120;

    private volatile boolean pageReady = false;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        SplashScreen splash = SplashScreen.installSplashScreen(this);
        splash.setKeepOnScreenCondition(() -> !pageReady);
        super.onCreate(savedInstanceState);

        Handler handler = new Handler(Looper.getMainLooper());
        handler.postDelayed(() -> pageReady = true, MAX_WAIT_MS);
        bridge.addWebViewListener(
            new WebViewListener() {
                @Override
                public void onPageLoaded(WebView webView) {
                    // a moment for the first frame to paint before the splash fades out
                    handler.postDelayed(() -> pageReady = true, PAINT_DELAY_MS);
                }
            }
        );
    }
}
