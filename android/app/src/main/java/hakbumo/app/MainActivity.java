package hakbumo.app;

import android.content.pm.ActivityInfo;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.View;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.core.graphics.Insets;
import androidx.core.splashscreen.SplashScreen;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.webkit.WebViewCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

/** 게임(assets/public)을 화면 가득 띄우는 창 하나. */
public class MainActivity extends BridgeActivity {

    /** 전체 화면이 아닌 웹뷰도 아래쪽 안전 여백을 env() 로 받기 시작한 판. */
    private static final int WEBVIEW_KNOWS_INSETS = 144;
    /** 게임이 이보다 늦게 떠도 시작 그림은 걷는다. */
    private static final long SPLASH_MOST_MS = 4000;
    private static final int TURNS_FROM_DP = 520;

    private volatile boolean drawn = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        SplashScreen splash = SplashScreen.installSplashScreen(this);
        long began = SystemClock.uptimeMillis();
        splash.setKeepOnScreenCondition(() -> !drawn && SystemClock.uptimeMillis() - began < SPLASH_MOST_MS);

        registerPlugin(GalleryPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        turnFor(getResources().getConfiguration().smallestScreenWidthDp);
        if (bridge == null) return; // 웹뷰가 없는 기기. BridgeActivity 가 안내 화면을 띄웠다.

        WebView web = bridge.getWebView();
        // 휴대폰의 글자 크기 설정은 웹뷰의 글자만 키우고 칸은 그대로 둔다. 글이 칸을 넘지 않게 게임이 정한 크기로 둔다.
        web.getSettings().setTextZoom(100);
        // 게임의 ‘글자 크게’는 화면 폭(meta viewport)을 줄여서 키운다. 펼친 폴드와 작은 태블릿에서는 반대로 폭을 넓게 적어 두 칸을 제대로 앉힌다.
        // 웹뷰는 이 둘을 켜야 그 폭을 따른다.
        web.getSettings().setUseWideViewPort(true);
        web.getSettings().setLoadWithOverviewMode(true);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setHapticFeedbackEnabled(false);
        bridge.addWebViewListener(
            new WebViewListener() {
                @Override
                public void onPageCommitVisible(WebView view, String url) {
                    drawn = true;
                }
            }
        );
        makeRoom(findViewById(android.R.id.content));
    }

    /**
     * 휴대폰은 세로로만, 태블릿과 펼친 폴더블은 돌리는 대로.
     * 흔히 쓰는 600 으로 가르면 화면 확대를 크게 해 둔 갤럭시 폴드(펼치면 짧은 쪽이 540~590)가 휴대폰으로 잡혀, 눕혀 들어도 화면이 옆으로 선다.
     */
    private void turnFor(int smallestWidthDp) {
        setRequestedOrientation(
            smallestWidthDp >= TURNS_FROM_DP ? ActivityInfo.SCREEN_ORIENTATION_FULL_USER : ActivityInfo.SCREEN_ORIENTATION_PORTRAIT
        );
    }

    @Override
    public void onConfigurationChanged(android.content.res.Configuration now) {
        super.onConfigurationChanged(now);
        turnFor(now.smallestScreenWidthDp);
        if (bridge != null) bridge.getWebView().getSettings().setTextZoom(100);
    }

    /**
     * 상태 막대와 카메라 자리는 게임 바탕색으로 비워 두고 게임은 그 아래에서 시작한다. 게임 화면이 창의 키(100svh)에 딱 맞춰 짜여 있어서
     * 위까지 밀어 넣으면 그만큼 아래가 잘린다. 아래쪽 막대 자리는 게임이 env(safe-area-inset-bottom) 으로 직접 비운다.
     */
    private void makeRoom(View box) {
        android.content.pm.PackageInfo webview = WebViewCompat.getCurrentWebViewPackage(this);
        int version = 0;
        try {
            if (webview != null && webview.versionName != null) version = Integer.parseInt(webview.versionName.split("\\.")[0]);
        } catch (NumberFormatException e) {
            // 모르는 판이면 아래 여백도 여기서 비운다.
        }
        boolean bottomByGame = version >= WEBVIEW_KNOWS_INSETS;
        int bars = WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout();
        ViewCompat.setOnApplyWindowInsetsListener(box, (view, insets) -> {
            Insets edge = insets.getInsets(bars);
            boolean typing = insets.isVisible(WindowInsetsCompat.Type.ime());
            int keys = typing ? insets.getInsets(WindowInsetsCompat.Type.ime()).bottom : 0;
            int bottom = typing ? Math.max(keys, edge.bottom) : bottomByGame ? 0 : edge.bottom;
            view.setPadding(edge.left, edge.top, edge.right, bottom);
            return new WindowInsetsCompat.Builder(insets)
                .setInsets(bars, Insets.of(0, 0, 0, bottom == 0 ? edge.bottom : 0))
                .setInsets(WindowInsetsCompat.Type.ime(), Insets.NONE)
                .setVisible(WindowInsetsCompat.Type.ime(), false)
                .build();
        });
    }

    // 웹뷰에 앱이 가려졌다고 알린다. 게임은 document.hidden 을 보고 소리와 날짜를 멈춘다.
    @Override
    public void onStop() {
        super.onStop();
        if (bridge != null) bridge.getWebView().onPause();
    }

    @Override
    public void onStart() {
        super.onStart();
        if (bridge != null) bridge.getWebView().onResume();
    }
}
