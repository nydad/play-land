package io.github.nydad.playland;

import android.net.Uri;
import android.os.Bundle;
import android.view.WindowManager;
import android.webkit.WebView;
import android.widget.Toast;
import androidx.activity.OnBackPressedCallback;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

// play land in a full-screen WebView: the hub (https://localhost/) and the three games in its acorn-guard/,
// tuna-land/ and swoosh-otter/ folders. The bars hide and the screen stays on while playing. The back button goes
// up one level: in a game it is the game's Escape key (Acorn Guard's pause menu, Tuna Land's menu, Swoosh Otter's
// pause), and a second back within 1.5 s returns to the hub through the game's own '← play land' button, which
// saves first. On the hub a second back within 1.5 s quits. hub/tests/app.mjs runs ESCAPE_JS and HUB_JS against the games.
public class MainActivity extends BridgeActivity {
    private static final long TWICE_MS = 1500;
    private static final String ESCAPE_JS =
        "document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape',bubbles:true}))";
    // Without a '← play land' button on the page, straight to the hub (the run keeps its last save).
    private static final String HUB_JS =
        "(function(){var b=document.querySelector('.ag-hub,.hub-back');if(b)b.click();else location.assign('../');})()";
    private long lastBack = 0;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        hideSystemBars();
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView web = getBridge().getWebView();
                boolean hub = isHub(web.getUrl());
                long now = System.currentTimeMillis();
                if (now - lastBack < TWICE_MS) {
                    lastBack = 0;
                    if (hub) finish();
                    else web.evaluateJavascript(HUB_JS, null);
                    return;
                }
                lastBack = now;
                Toast.makeText(MainActivity.this, hub ? "한 번 더 누르면 play land를 나가요" : "한 번 더 누르면 play land로 돌아가요",
                    Toast.LENGTH_SHORT).show();
                if (!hub) web.evaluateJavascript(ESCAPE_JS, null);
            }
        });
    }

    private static boolean isHub(String url) {
        String path = url == null ? null : Uri.parse(url).getPath();
        return path == null || path.isEmpty() || path.equals("/") || path.equals("/index.html");
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemBars();
    }

    private void hideSystemBars() {
        WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        bars.hide(WindowInsetsCompat.Type.systemBars());
        bars.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
    }
}
