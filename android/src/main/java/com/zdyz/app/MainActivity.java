package com.zdyz.app;

import android.app.Activity;
import android.content.res.Configuration;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.TextView;

public class MainActivity extends Activity {

    private static final String HOME = "https://hizdyz.github.io/";
    private WebView web;

    /* 顶栏配色：站点把「当前是什么主题」告诉原生层，状态栏跟着变 */
    private static final int C_LIGHT = Color.parseColor("#F6F5F1");
    private static final int C_PAPER = Color.parseColor("#F6F3EC");
    private static final int C_SKY   = Color.parseColor("#B8CBE0");
    private static final int C_DARK  = Color.parseColor("#0D0F13");
    private static final int C_PAGE  = Color.parseColor("#F6F5F1");
    private boolean wasNight;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setAllowFileAccess(false);
        s.setMediaPlaybackRequiresUserGesture(true);
        applyWebDark(s);
        web.setBackgroundColor(isNight() ? C_DARK : C_PAGE);
        wasNight = isNight();

        web.addJavascriptInterface(new Object() {
            @JavascriptInterface
            public void bar(final String mode) {
                runOnUiThread(new Runnable() {
                    public void run() { applyBar(mode); }
                });
            }
        }, "ZDYZX");

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                String u = req.getUrl() == null ? "" : req.getUrl().toString();
                return !(u.startsWith("http://") || u.startsWith("https://"));
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                if (url != null && url.startsWith(HOME)) syncBar(view);
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest req, WebResourceError err) {
                if (req != null && req.isForMainFrame()) showOffline();
            }
        });

        setContentView(web);
        applyBar(isNight() ? "dark" : "light");
        web.loadUrl(HOME);
    }

    /* WebView 默认不跟系统深浅色，要显式打开：33+ 用 algorithmicDarkening，29–32 用 forceDark */
    @SuppressWarnings("deprecation")
    private void applyWebDark(WebSettings s) {
        boolean night = isNight();
        if (Build.VERSION.SDK_INT >= 33) {
            s.setAlgorithmicDarkeningAllowed(true);
        } else if (Build.VERSION.SDK_INT >= 29) {
            s.setForceDark(night ? WebSettings.FORCE_DARK_ON : WebSettings.FORCE_DARK_OFF);
        }
    }

    private boolean isNight() {
        int mode = getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK;
        return mode == Configuration.UI_MODE_NIGHT_YES;
    }

    /* 让页面回报当前主题，原生层据此改状态栏 */
    private void syncBar(WebView view) {
        String js = "(function(){try{" +
                "var d=document.documentElement;" +
                "var fx=d.getAttribute('data-fx')==='on';" +
                "var ink=d.getAttribute('data-theme')==='ink';" +
                "var night=window.matchMedia('(prefers-color-scheme: dark)').matches;" +
                "var m=fx?'sky':ink?'paper':(night?'dark':'light');" +
                "if(window.ZDYZX&&window.ZDYZX.bar)window.ZDYZX.bar(m);" +
                "}catch(e){}})();";
        view.evaluateJavascript(js, null);
    }

    @SuppressWarnings("deprecation")
    private void applyBar(String mode) {
        Window w = getWindow();
        int color;
        boolean lightIcons;
        if (isNight() || "dark".equals(mode)) {
            color = C_DARK;
            lightIcons = true;
        } else {
            lightIcons = false;
            if ("sky".equals(mode)) color = C_SKY;
            else if ("paper".equals(mode)) color = C_PAPER;
            else color = C_LIGHT;
        }
        w.setStatusBarColor(color);

        View decor = w.getDecorView();
        int flags = decor.getSystemUiVisibility();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            if (lightIcons) flags &= ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
            else flags |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            w.setNavigationBarColor(color);
            if (lightIcons) flags &= ~View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
            else flags |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
        }
        decor.setSystemUiVisibility(flags);
    }

    @Override
    public void onConfigurationChanged(Configuration cfg) {
        super.onConfigurationChanged(cfg);
        boolean night = isNight();
        if (web != null) {
            WebSettings s = web.getSettings();
            applyWebDark(s);
            web.setBackgroundColor(night ? C_DARK : C_PAGE);
            /* WebView 对 prefers-color-scheme 的刷新不可靠，切了深浅色就重载一次 */
            if (night != wasNight) {
                wasNight = night;
                web.reload();
            }
        }
        applyBar(night ? "dark" : "light");
    }

    /* 断网时给一个说明页，别显示 Chromium 的错误页 */
    private void showOffline() {
        FrameLayout box = new FrameLayout(this);
        box.setBackgroundColor(C_PAGE);
        TextView tv = new TextView(this);
        tv.setText("连不上网站\n\n检查网络后再打开。");
        tv.setTextSize(16);
        tv.setTextColor(Color.parseColor("#33302A"));
        tv.setGravity(Gravity.CENTER);
        tv.setPadding(48, 48, 48, 48);
        box.addView(tv, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(box);
    }

    @Override
    public void onBackPressed() {
        if (web != null && web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            web.loadUrl("about:blank");
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
