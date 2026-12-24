package com.looperzone.money;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.webkit.*;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

public class MainActivity extends Activity {
  /** Reserved address for in-app pages; nothing is loaded from the internet. Do not change it: saved data belongs to this address. */
  private static final String HOME = "https://appassets.androidplatform.net/";
  private static final int SAVE = 1, OPEN = 2;
  private WebView web;
  private String pending;
  private ValueCallback<Uri[]> picker;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    web = new WebView(this);
    web.setBackgroundColor(getColor(R.color.bg));
    web.getSettings().setJavaScriptEnabled(true);
    web.getSettings().setDomStorageEnabled(true);
    web.addJavascriptInterface(new Bridge(), "Android");
    web.setWebViewClient(new WebViewClient() {
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        Uri u = r.getUrl();
        if (r.hasGesture() && "https".equals(u.getScheme()) && !u.toString().startsWith(HOME)) {
          try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { Toast.makeText(MainActivity.this, "No browser found", Toast.LENGTH_LONG).show(); }
        }
        return true;
      }
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
        if (HOME.equals(r.getUrl().toString())) {
          try { return new WebResourceResponse("text/html", "utf-8", getAssets().open("index.html")); } catch (IOException ignored) { }
        }
        return new WebResourceResponse("text/plain", "utf-8", new ByteArrayInputStream(new byte[0]));
      }
    });
    web.setWebChromeClient(new WebChromeClient() {
      @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
        if (picker != null) picker.onReceiveValue(null);
        picker = cb;
        try {
          startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), OPEN);
        } catch (Exception e) { picker = null; return false; }
        return true;
      }
    });
    setContentView(web);
    web.loadUrl(HOME);
  }

  @Override protected void onActivityResult(int req, int res, Intent data) {
    super.onActivityResult(req, res, data);
    Uri uri = res == RESULT_OK && data != null ? data.getData() : null;
    if (req == OPEN && picker != null) {
      picker.onReceiveValue(uri == null ? null : new Uri[]{uri});
      picker = null;
    } else if (req == SAVE && uri != null && pending != null) {
      try (OutputStream o = getContentResolver().openOutputStream(uri)) {
        o.write(pending.getBytes(StandardCharsets.UTF_8));
        Toast.makeText(this, "Saved", Toast.LENGTH_SHORT).show();
      } catch (Exception e) { Toast.makeText(this, "Could not save the file", Toast.LENGTH_LONG).show(); }
      pending = null;
    }
  }

  @Override public void onBackPressed() {
    web.evaluateJavascript("lzBack()", r -> { if (!"true".equals(r)) finish(); });
  }

  private class Bridge {
    @JavascriptInterface public void setReminders(String json) { Reminder.store(getApplicationContext(), json); }
    @JavascriptInterface public void setBars(String page, String bar, boolean light) {
      runOnUiThread(() -> {
        try {
          getWindow().setStatusBarColor(Color.parseColor(page));
          getWindow().setNavigationBarColor(Color.parseColor(bar));
          web.setBackgroundColor(Color.parseColor(page));
        } catch (IllegalArgumentException e) { return; }
        int flags = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
        getWindow().getDecorView().setSystemUiVisibility(light ? flags : 0);
      });
    }
    @JavascriptInterface public void askNotify() {
      if (Build.VERSION.SDK_INT >= 33) runOnUiThread(() -> requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 3));
    }
    @JavascriptInterface public void saveFile(String name, String text) {
      runOnUiThread(() -> {
        pending = text;
        try {
          startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(name.endsWith(".csv") ? "text/csv" : name.endsWith(".pdf") ? "application/pdf" : "application/json").putExtra(Intent.EXTRA_TITLE, name), SAVE);
        } catch (Exception e) { Toast.makeText(MainActivity.this, "No file app found", Toast.LENGTH_LONG).show(); }
      });
    }
  }
}
