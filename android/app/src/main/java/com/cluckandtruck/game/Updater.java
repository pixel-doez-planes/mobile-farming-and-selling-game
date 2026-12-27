package com.cluckandtruck.game;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageInstaller;
import android.content.pm.PackageManager;
import android.os.Build;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * Looks at the newest release on GitHub and, when the player asks, downloads its APK and hands it to Android.
 * Android shows its own "update this app?" question and refuses anything not signed with this app's key.
 */
class Updater {
    static final String LATEST = "https://api.github.com/repos/pixel-doez-planes/mobile-farming-and-selling-game/releases/latest";
    static final String FILES = "https://github.com/pixel-doez-planes/mobile-farming-and-selling-game/releases/download/";
    private static final String TAG = "CluckUpdate";
    private static final long MAX_BYTES = 200L << 20;

    /** Told what is going on: checking, offline, latest, ready, loading or failed. */
    interface Listener { void on(String state, String version, int percent); }

    private final Activity app;
    private final String done; // the installer's answer comes back under this name
    private final Listener listener;
    private boolean busy;
    private String version = "", link;

    private final BroadcastReceiver result = new BroadcastReceiver() {
        @Override
        @SuppressWarnings("deprecation")
        public void onReceive(Context c, Intent i) {
            int status = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
            Log.i(TAG, "install status " + status + " " + i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE));
            if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) {
                Intent ask = i.getParcelableExtra(Intent.EXTRA_INTENT);
                if (ask != null) app.startActivity(ask);
                tell("ready", 0); // still offered if the player says no
            } else if (status == PackageInstaller.STATUS_FAILURE_ABORTED) {
                tell("ready", 0);
            } else if (status != PackageInstaller.STATUS_SUCCESS) {
                tell("failed", 0);
            }
        }
    };

    Updater(Activity app, Listener listener) {
        this.app = app;
        done = app.getPackageName() + ".INSTALL_RESULT";
        this.listener = listener;
        IntentFilter f = new IntentFilter(done);
        if (Build.VERSION.SDK_INT >= 33) app.registerReceiver(result, f, Context.RECEIVER_NOT_EXPORTED);
        else app.registerReceiver(result, f);
    }

    void close() {
        app.unregisterReceiver(result);
    }

    String installed() {
        try {
            return app.getPackageManager().getPackageInfo(app.getPackageName(), 0).versionName;
        } catch (PackageManager.NameNotFoundException e) {
            return "";
        }
    }

    private void tell(String state, int percent) {
        app.runOnUiThread(() -> { if (!app.isDestroyed()) listener.on(state, version, percent); });
    }

    /** True when a, such as "1.10", is newer than b, such as "1.9". */
    static boolean newer(String a, String b) {
        String[] x = a.split("\\."), y = b.split("\\.");
        for (int i = 0; i < Math.max(x.length, y.length); i++) {
            int d = part(x, i) - part(y, i);
            if (d != 0) return d > 0;
        }
        return false;
    }

    private static int part(String[] s, int i) {
        try {
            return i < s.length ? Integer.parseInt(s[i].trim()) : 0;
        } catch (NumberFormatException e) {
            return 0;
        }
    }

    /** Asks GitHub for the newest release. Stays quiet about problems unless the player asked. */
    void check(boolean asked) {
        if (busy) return;
        busy = true;
        if (asked) tell("checking", 0);
        new Thread(() -> {
            String state;
            try {
                HttpURLConnection c = open(LATEST);
                try (InputStream in = c.getInputStream()) {
                    JSONObject release = new JSONObject(read(in));
                    String v = release.getString("tag_name").replaceFirst("^v", "");
                    JSONArray files = release.getJSONArray("assets");
                    // a release can hold both apps: the developer one has "developer" in its file name
                    boolean developer = app.getPackageName().endsWith(".developer");
                    String found = null;
                    for (int i = 0; i < files.length(); i++) {
                        String u = files.getJSONObject(i).getString("browser_download_url");
                        if (u.startsWith(FILES) && u.endsWith(".apk") && u.substring(FILES.length()).toLowerCase(java.util.Locale.ROOT).contains("developer") == developer) found = u;
                    }
                    boolean ready = found != null && newer(v, installed());
                    version = ready ? v : "";
                    link = ready ? found : null;
                    state = ready ? "ready" : "latest";
                } finally {
                    c.disconnect();
                }
            } catch (Exception e) {
                Log.w(TAG, "check failed", e);
                state = link != null ? "ready" : asked ? "offline" : "";
            }
            busy = false;
            tell(state, 0);
        }).start();
    }

    /** Downloads the update straight into Android's installer, which then asks the player. */
    void install() {
        if (busy || link == null) return;
        busy = true;
        tell("loading", 0);
        final String from = link;
        new Thread(() -> {
            PackageInstaller installer = app.getPackageManager().getPackageInstaller();
            int id = -1;
            try {
                PackageInstaller.SessionParams p = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
                p.setAppPackageName(app.getPackageName());
                id = installer.createSession(p);
                try (PackageInstaller.Session session = installer.openSession(id)) {
                    HttpURLConnection c = open(from);
                    try (InputStream in = c.getInputStream(); OutputStream out = session.openWrite("update.apk", 0, -1)) {
                        long size = c.getContentLengthLong(), got = 0;
                        int shown = 0;
                        byte[] b = new byte[32768];
                        for (int n; (n = in.read(b)) > 0; ) {
                            out.write(b, 0, n);
                            got += n;
                            if (got > MAX_BYTES) throw new IOException("too big");
                            int now = size > 0 ? (int) (got * 100 / size) : 0;
                            if (now >= shown + 5) tell("loading", shown = now);
                        }
                        if (size > 0 && got != size) throw new IOException("cut off");
                        session.fsync(out);
                    } finally {
                        c.disconnect();
                    }
                    Intent i = new Intent(done).setPackage(app.getPackageName());
                    int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0); // the installer adds its answer
                    session.commit(PendingIntent.getBroadcast(app, id, i, flags).getIntentSender());
                }
            } catch (Exception e) {
                Log.w(TAG, "update failed", e);
                if (id != -1) try { installer.abandonSession(id); } catch (Exception gone) { /* already closed */ }
                tell("failed", 0);
            }
            busy = false;
        }).start();
    }

    private static HttpURLConnection open(String url) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(15000);
        c.setReadTimeout(30000);
        c.setRequestProperty("User-Agent", "CluckAndTruck");
        if (c.getResponseCode() != 200) throw new IOException("answer " + c.getResponseCode());
        return c;
    }

    private static String read(InputStream in) throws IOException {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        byte[] b = new byte[8192];
        for (int n; (n = in.read(b)) > 0 && o.size() < 4 << 20; ) o.write(b, 0, n);
        return o.toString("UTF-8");
    }
}
