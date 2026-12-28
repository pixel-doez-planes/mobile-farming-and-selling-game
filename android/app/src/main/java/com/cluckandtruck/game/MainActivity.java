package com.cluckandtruck.game;

import android.app.Activity;
import android.graphics.Color;
import android.media.AudioAttributes;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.IOException;

/** Shows the game, which is a web page stored inside the app, full screen. */
public class MainActivity extends Activity {
    // A made-up address that never leaves the phone. It must not change: the saved farm belongs to it.
    private static final String HOST = "game.cluckandtruck.invalid";
    private static long lastRestart = -60000;
    private WebView web;
    private Updater updater;
    private Vibrator motor;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        motor = getSystemService(Vibrator.class);
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(0x6F, 0xA5, 0x44));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true); // where the farm is saved
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        web.setWebViewClient(new Files());
        web.addJavascriptInterface(new Bridge(), "CluckApp"); // safe: only the page inside the app is ever loaded
        setContentView(web);
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0, this::back);
        }
        updater = new Updater(this, (now, version, percent) -> {
            if (web != null) web.evaluateJavascript("window.appUpdate&&appUpdate('" + now + "'," + JSONObject.quote(version) + "," + percent + ")", null);
        });
        fullScreen();
        web.loadUrl("https://" + HOST + "/index.html");
    }

    /** What the page can ask of the app. */
    private class Bridge {
        @JavascriptInterface public String version() { return updater.installed(); }
        @JavascriptInterface public void check() { runOnUiThread(() -> updater.check(true)); }
        @JavascriptInterface public void install() { runOnUiThread(() -> updater.install()); }
        /** Pairs of "milliseconds,strength" with strengths from 0 (a pause) to 255. */
        @JavascriptInterface public void vibrate(String pairs) {
            if (motor == null || !motor.hasVibrator()) return;
            String[] p = pairs.split(",");
            long[] times = new long[p.length / 2 + 1]; // starts with a pause of nothing, as motors without strengths go off, on, off, on
            int[] strengths = new int[times.length];
            for (int i = 1; i < times.length; i++) {
                times[i] = Math.min(400, Long.parseLong(p[i * 2 - 2]));
                strengths[i] = Math.max(0, Math.min(255, Integer.parseInt(p[i * 2 - 1])));
            }
            motor.vibrate(motor.hasAmplitudeControl() ? VibrationEffect.createWaveform(times, strengths, -1) : VibrationEffect.createWaveform(times, -1),
                    new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_GAME).build());
        }
    }

    /** Hands the page its files from inside the app. Anything else is refused. */
    private class Files extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            String path = r.getUrl().getPath();
            if (HOST.equals(r.getUrl().getHost()) && path != null && path.length() > 1) {
                try {
                    String type = path.endsWith(".html") ? "text/html" : path.endsWith(".js") ? "text/javascript"
                            : path.endsWith(".woff2") ? "font/woff2" : "application/octet-stream";
                    return new WebResourceResponse(type, type.startsWith("text/") ? "utf-8" : null, getAssets().open(path.substring(1)));
                } catch (IOException missing) {
                    // falls through to "not found"
                }
            }
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, new ByteArrayInputStream(new byte[0]));
        }

        @Override
        public void onPageFinished(WebView v, String url) {
            updater.check(false);
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            return true; // the game never leaves its own page
        }

        @Override
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            // Android reclaimed the page's memory: start it again from the save, unless it keeps failing
            setContentView(new View(MainActivity.this));
            v.destroy();
            web = null;
            long now = SystemClock.elapsedRealtime();
            boolean again = now - lastRestart < 20000;
            lastRestart = now;
            if (again || isFinishing()) finish(); else recreate();
            return true;
        }
    }

    /** Back closes an open sheet first, then leaves the game (which stays ready in the background). */
    private void back() {
        if (web == null) { finish(); return; }
        web.evaluateJavascript("(()=>{for(const [s,x] of [['win','winX'],['shop','shopX']]){const e=document.getElementById(s),b=document.getElementById(x);"
                + "if(e&&b&&e.classList.contains('on')){b.click();return true}}return false})()",
                open -> { if (!"true".equals(open)) moveTaskToBack(true); });
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        back();
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (web != null) {
            web.evaluateJavascript("dispatchEvent(new Event('pagehide'))", null); // makes the game save
            web.onPause();
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
    }

    @Override
    protected void onDestroy() {
        updater.close();
        if (web != null) web.destroy();
        super.onDestroy();
    }

    @Override
    public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (focused) fullScreen();
    }

    @SuppressWarnings("deprecation")
    private void fullScreen() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getDecorView().getWindowInsetsController();
            if (c != null) {
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                c.hide(WindowInsets.Type.systemBars());
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }
}
