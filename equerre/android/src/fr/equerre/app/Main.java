package fr.equerre.app;

import android.app.Activity;
import android.content.ClipData;
import android.content.ContentValues;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Bundle;
import android.util.Base64;
import android.view.View;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;
import java.util.*;

/** Équerre : l'application web embarquée, sans connexion. */
public class Main extends Activity {
  static final String HOST = "equerre.local", HOME = "https://" + HOST + "/index.html";
  static final int PICK = 1, SHOT = 2, COMMUN = 3, VOIX = 4, PIECE = 393216;
  static final String SAUVES = "Download/Equerre/Sauvegardes/";
  static final Uri DOWNLOADS = Uri.parse("content://media/external/downloads"), IMAGES = Uri.parse("content://media/external/images/media");
  WebView web; ValueCallback<Uri[]> wait; Uri shot, last; String lastMime = "", got = "";
  Maj maj;
  volatile byte[] commun = new byte[0], copie = new byte[0];

  @Override public void onCreate(Bundle b) {
    super.onCreate(b);
    web = new WebView(this); setContentView(web); web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    WebSettings s = web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setDatabaseEnabled(true); s.setAllowFileAccess(false);
    s.setTextZoom(100); s.setSupportZoom(false); s.setUseWideViewPort(true); s.setMediaPlaybackRequiresUserGesture(false);
    web.addJavascriptInterface(new Natif(), "Natif");
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return serve(r.getUrl()); }
      public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        Uri u = r.getUrl(); if (HOST.equals(u.getHost())) return false;
        // lien touché dans l'appli (sources du cours) : s'ouvre dans le navigateur
        if ("https".equals(u.getScheme()) && r.hasGesture()) try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { }
        return true;
      }
    });
    web.setWebChromeClient(new WebChromeClient() {
      @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) { return choose(cb, p); }
    });
    take(getIntent()); web.loadUrl(HOME);
  }

  /** Projet ou sauvegarde ouvert avec l'application, ou partagé vers elle. */
  void take(Intent i) {
    if (i == null) return; Uri u = Intent.ACTION_VIEW.equals(i.getAction()) ? i.getData() : Intent.ACTION_SEND.equals(i.getAction()) ? (Uri) i.getParcelableExtra(Intent.EXTRA_STREAM) : null; if (u == null || !"content".equals(u.getScheme())) return;
    try { InputStream s = getContentResolver().openInputStream(u); ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[65536]; int n; try { while ((n = s.read(b)) > 0 && o.size() < 200000000) o.write(b, 0, n); } finally { s.close(); } got = Base64.encodeToString(o.toByteArray(), Base64.NO_WRAP); } catch (Exception e) { got = ""; }
  }
  @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); take(i); web.evaluateJavascript("window.recevoir&&recevoir()", null); }

  /** Les fichiers viennent de l'application ; tout le reste est refusé. */
  WebResourceResponse serve(Uri u) {
    if (!"https".equals(u.getScheme()) && !"http".equals(u.getScheme())) return null;
    try {
      if (!HOST.equals(u.getHost())) throw new FileNotFoundException();
      String p = u.getPath(); if (p == null || p.length() < 2) p = "/index.html"; p = p.substring(1);
      String m = p.endsWith(".html") ? "text/html" : p.endsWith(".css") ? "text/css" : p.endsWith(".js") ? "text/javascript" : p.endsWith(".woff2") ? "font/woff2" : "application/octet-stream";
      return new WebResourceResponse(m, m.startsWith("text") ? "utf-8" : null, getAssets().open("www/" + p));
    } catch (IOException e) { return new WebResourceResponse("text/plain", "utf-8", 404, "Absent", new HashMap<String, String>(), new ByteArrayInputStream(new byte[0])); }
  }

  boolean choose(ValueCallback<Uri[]> cb, WebChromeClient.FileChooserParams p) {
    if (wait != null) wait.onReceiveValue(null); wait = cb; shot = null;
    boolean img = false; for (String t : p.getAcceptTypes()) if (t != null && t.startsWith("image")) img = true;
    try {
      if (p.isCaptureEnabled()) {
        ContentValues v = new ContentValues(); v.put("_display_name", "Equerre_" + System.currentTimeMillis() + ".jpg"); v.put("mime_type", "image/jpeg"); v.put("relative_path", "Pictures/Equerre");
        shot = getContentResolver().insert(IMAGES, v); Intent i = new Intent("android.media.action.IMAGE_CAPTURE"); i.putExtra("output", shot); i.setClipData(ClipData.newRawUri("", shot)); i.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
        startActivityForResult(i, SHOT); return true;
      }
      Intent i = new Intent(Intent.ACTION_GET_CONTENT); i.addCategory(Intent.CATEGORY_OPENABLE); i.setType(img ? "image/*" : "*/*"); i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, p.getMode() == WebChromeClient.FileChooserParams.MODE_OPEN_MULTIPLE);
      startActivityForResult(i, PICK); return true;
    } catch (Exception e) { dropShot(); wait = null; cb.onReceiveValue(null); return true; }
  }

  void dropShot() { if (shot != null) try { getContentResolver().delete(shot, null, null); } catch (Exception e) { } shot = null; }

  @Override protected void onActivityResult(int q, int r, Intent d) {
    if (q == VOIX) {
      ArrayList<String> t = r == RESULT_OK && d != null ? d.getStringArrayListExtra(android.speech.RecognizerIntent.EXTRA_RESULTS) : null;
      js("window.dictee&&dictee(" + org.json.JSONObject.quote(t == null || t.isEmpty() ? "" : t.get(0)) + ")"); return;
    }
    if (q == COMMUN) {
      Uri u = r == RESULT_OK && d != null ? d.getData() : null; if (u == null) return;
      try { getContentResolver().takePersistableUriPermission(u, Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION); } catch (Exception e) { dire("Ce dossier ne permet pas la mise à jour automatique"); return; }
      String n = nom(u); getPreferences(MODE_PRIVATE).edit().putString("commun", u.toString()).putString("nom", n.length() == 0 ? "Fichier commun" : n).apply(); js("window.Atelier&&Atelier.choisi()"); return;
    }
    ValueCallback<Uri[]> cb = wait; wait = null; List<Uri> l = new ArrayList<Uri>();
    if (q == SHOT) { if (r == RESULT_OK && shot != null) { l.add(shot); shot = null; } else dropShot(); }
    else if (q == PICK && r == RESULT_OK && d != null) { ClipData c = d.getClipData(); if (c != null) for (int i = 0; i < c.getItemCount(); i++) l.add(c.getItemAt(i).getUri()); else if (d.getData() != null) l.add(d.getData()); }
    if (cb != null) cb.onReceiveValue(l.isEmpty() ? null : l.toArray(new Uri[0]));
  }

  @Override protected void onStart() { super.onStart(); if (maj == null) maj = new Maj(this); maj.chercher(); }

  @Override public void onWindowFocusChanged(boolean f) {
    super.onWindowFocusChanged(f);
    if (f) web.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION);
  }

  @Override public void onBackPressed() {
    web.evaluateJavascript("!!(window.retour&&retour())", new ValueCallback<String>() { @Override public void onReceiveValue(String v) { if (!"true".equals(v)) moveTaskToBack(true); } });
  }

  void js(final String c) { runOnUiThread(new Runnable() { @Override public void run() { web.evaluateJavascript(c, null); } }); }
  void dire(final String t) { runOnUiThread(new Runnable() { @Override public void run() { Toast.makeText(Main.this, t, Toast.LENGTH_LONG).show(); } }); }
  void lancer(final Intent i, final int code) {
    runOnUiThread(new Runnable() { @Override public void run() { try { if (code > 0) startActivityForResult(i, code); else startActivity(i); } catch (Exception e) { dire("Aucune application pour cette action"); } } });
  }
  Uri uriCommun() { String u = getPreferences(MODE_PRIVATE).getString("commun", ""); return u.length() == 0 ? null : Uri.parse(u); }
  String nom(Uri u) {
    try { Cursor c = getContentResolver().query(u, new String[]{"_display_name"}, null, null, null); try { return c.moveToFirst() && c.getString(0) != null ? c.getString(0) : ""; } finally { c.close(); } } catch (Exception e) { return ""; }
  }
  /** « rwt » remplace tout le contenu ; certains espaces de stockage n'acceptent que « wt ». */
  OutputStream sortie(Uri u) throws IOException {
    try { return getContentResolver().openOutputStream(u, "rwt"); } catch (Exception e) { return getContentResolver().openOutputStream(u, "wt"); }
  }

  class Natif {
    // Fichier commun à plusieurs appareils : choisi une fois, puis lu et écrit sans rien demander
    @JavascriptInterface public String communNom() { return uriCommun() == null ? "" : getPreferences(MODE_PRIVATE).getString("nom", "Fichier commun"); }
    @JavascriptInterface public void communChoisir(boolean creer) {
      Intent i = new Intent(creer ? Intent.ACTION_CREATE_DOCUMENT : Intent.ACTION_OPEN_DOCUMENT); i.addCategory(Intent.CATEGORY_OPENABLE); i.setType(creer ? "application/json" : "*/*"); if (creer) i.putExtra(Intent.EXTRA_TITLE, "Equerre-commun.json");
      i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION); lancer(i, COMMUN);
    }
    @JavascriptInterface public void communOublier() {
      Uri u = uriCommun(); if (u != null) try { getContentResolver().releasePersistableUriPermission(u, Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION); } catch (Exception e) { }
      getPreferences(MODE_PRIVATE).edit().remove("commun").remove("nom").apply();
    }
    @JavascriptInterface public void communLire() {
      new Thread() { @Override public void run() {
        boolean ok = false;
        try {
          InputStream s = getContentResolver().openInputStream(uriCommun()); ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[65536]; int n;
          try { while ((n = s.read(b)) > 0) o.write(b, 0, n); } finally { s.close(); }
          commun = o.toByteArray(); ok = true;
        } catch (Exception | OutOfMemoryError e) { commun = new byte[0]; }
        js("window.Atelier&&Atelier.fini(" + ok + ")");
      } }.start();
    }
    @JavascriptInterface public String communPart(int i) {
      byte[] c = commun; long d = (long) i * PIECE; if (i < 0 || d >= c.length) { commun = new byte[0]; return ""; }
      return Base64.encodeToString(c, (int) d, Math.min(PIECE, c.length - (int) d), Base64.NO_WRAP);
    }
    @JavascriptInterface public void communEcrire(final String id) {
      new Thread() { @Override public void run() {
        boolean ok = false; File t = tmp(id);
        try {
          InputStream i = new FileInputStream(t); try { OutputStream o = sortie(uriCommun()); byte[] b = new byte[65536]; int n; try { while ((n = i.read(b)) > 0) o.write(b, 0, n); } finally { o.close(); } } finally { i.close(); }
          ok = true;
        } catch (Exception e) { } finally { t.delete(); }
        js("window.Atelier&&Atelier.fini(" + ok + ")");
      } }.start();
    }
    // Sauvegardes datées dans Téléchargements : elles restent quand l'application est désinstallée. Seules les copies faites par cette installation sont listées.
    @JavascriptInterface public void sauveEcrire(final String id, final String name) {
      new Thread() { @Override public void run() {
        Uri u = null; File t = tmp(id); String fait = "";
        try {
          ContentValues v = new ContentValues(); v.put("_display_name", name.replace('/', '-')); v.put("mime_type", "application/json"); v.put("relative_path", SAUVES); v.put("is_pending", 1); u = getContentResolver().insert(DOWNLOADS, v);
          InputStream i = new FileInputStream(t); try { OutputStream o = getContentResolver().openOutputStream(u); byte[] b = new byte[65536]; int n; try { while ((n = i.read(b)) > 0) o.write(b, 0, n); } finally { o.close(); } } finally { i.close(); }
          ContentValues w = new ContentValues(); w.put("is_pending", 0); getContentResolver().update(u, w, null, null); fait = u.getLastPathSegment();
        } catch (Exception e) { if (u != null) try { getContentResolver().delete(u, null, null); } catch (Exception x) { } } finally { t.delete(); }
        js("window.Sauve&&Sauve.fini(" + org.json.JSONObject.quote(fait) + ")");
      } }.start();
    }
    @JavascriptInterface public String sauveListe() {
      org.json.JSONArray l = new org.json.JSONArray();
      try {
        Cursor c = getContentResolver().query(DOWNLOADS, new String[]{"_id", "_size", "date_added"}, "relative_path=?", new String[]{SAUVES}, null);
        try { while (c.moveToNext()) l.put(new org.json.JSONObject().put("id", c.getString(0)).put("o", c.getLong(1)).put("t", c.getLong(2) * 1000)); } finally { c.close(); }
      } catch (Exception e) { }
      return l.toString();
    }
    /** L'adresse d'une copie, seulement si elle est bien dans le dossier des sauvegardes. */
    Uri sauve(String id) throws IOException {
      Uri u = Uri.withAppendedPath(DOWNLOADS, String.valueOf(Long.parseLong(id))); Cursor c = getContentResolver().query(u, new String[]{"relative_path"}, null, null, null);
      try { if (c == null || !c.moveToFirst() || !SAUVES.equals(c.getString(0))) throw new IOException("Absente"); } finally { if (c != null) c.close(); } return u;
    }
    @JavascriptInterface public void sauveSuppr(String id) { try { getContentResolver().delete(sauve(id), null, null); } catch (Exception e) { } }
    @JavascriptInterface public void sauveLire(final String id) {
      new Thread() { @Override public void run() {
        String ok = "";
        try { InputStream s = getContentResolver().openInputStream(sauve(id)); ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[65536]; int n; try { while ((n = s.read(b)) > 0) o.write(b, 0, n); } finally { s.close(); } copie = o.toByteArray(); ok = "1"; } catch (Exception | OutOfMemoryError e) { copie = new byte[0]; }
        js("window.Sauve&&Sauve.fini('" + ok + "')");
      } }.start();
    }
    @JavascriptInterface public String sauvePart(int i) {
      byte[] c = copie; long d = (long) i * PIECE; if (i < 0 || d >= c.length) { copie = new byte[0]; return ""; }
      return Base64.encodeToString(c, (int) d, Math.min(PIECE, c.length - (int) d), Base64.NO_WRAP);
    }
    /** Numéro composé sans lancer l'appel, et itinéraire ; rien d'autre. */
    @JavascriptInterface public void ouvrir(String u) {
      if (u.startsWith("tel:")) lancer(new Intent(Intent.ACTION_DIAL, Uri.parse(u)), 0); else if (u.startsWith("geo:")) lancer(new Intent(Intent.ACTION_VIEW, Uri.parse(u)), 0);
    }
    // dictée : la fenêtre de reconnaissance vocale de l'appareil ; le texte revient dans window.dictee, vide si elle est fermée
    @JavascriptInterface public void dicter() {
      final Intent i = new Intent(android.speech.RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
      i.putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE_MODEL, android.speech.RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
      i.putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE, "fr-FR"); i.putExtra(android.speech.RecognizerIntent.EXTRA_PROMPT, "Dites votre note");
      runOnUiThread(new Runnable() { @Override public void run() {
        try { startActivityForResult(i, VOIX); } catch (Exception e) { dire("La reconnaissance vocale n’est pas installée sur cet appareil. Utilisez le micro du clavier."); js("window.dictee&&dictee('')"); }
      } });
    }
    @JavascriptInterface public String recu(int from) { String g = got; return from >= g.length() ? "" : g.substring(from, Math.min(g.length(), from + 2000000)); }
    @JavascriptInterface public void lu() { got = ""; }
    @JavascriptInterface public void part(String id, String b64) throws IOException {
      FileOutputStream o = new FileOutputStream(tmp(id), true); try { o.write(Base64.decode(b64, Base64.DEFAULT)); } finally { o.close(); }
    }
    @JavascriptInterface public boolean end(String id, String name, String mime) {
      File t = tmp(id); Uri u = null;
      try {
        if (mime == null || mime.length() == 0) mime = "application/octet-stream"; int c = mime.indexOf(';'); if (c > 0) mime = mime.substring(0, c);
        ContentValues v = new ContentValues(); v.put("_display_name", name.replace('/', '-')); v.put("mime_type", mime); v.put("relative_path", "Download/Equerre"); u = getContentResolver().insert(DOWNLOADS, v);
        InputStream i = new FileInputStream(t); OutputStream o = getContentResolver().openOutputStream(u); byte[] b = new byte[65536]; int n; try { while ((n = i.read(b)) > 0) o.write(b, 0, n); } finally { i.close(); o.close(); }
        last = u; lastMime = mime; return true;
      } catch (Exception e) { if (u != null) getContentResolver().delete(u, null, null); return false; } finally { t.delete(); }
    }
    @JavascriptInterface public void envoyer() {
      if (last == null) return; final Intent i = new Intent(Intent.ACTION_SEND); i.setType(lastMime); i.putExtra(Intent.EXTRA_STREAM, last); i.setClipData(ClipData.newRawUri("", last)); i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
      runOnUiThread(new Runnable() { @Override public void run() { startActivity(Intent.createChooser(i, "Envoyer le fichier")); } });
    }
    File tmp(String id) { return new File(getCacheDir(), "x" + id.replaceAll("[^a-zA-Z0-9]", "")); }
  }
}
