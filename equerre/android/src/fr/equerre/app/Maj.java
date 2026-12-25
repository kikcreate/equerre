package fr.equerre.app;

import android.app.*;
import android.content.*;
import android.content.pm.*;
import android.os.Build;
import android.os.Bundle;
import android.widget.Toast;
import java.io.*;
import java.net.*;
import java.util.*;
import org.json.*;

/**
 * Mise à jour depuis les publications GitHub : l'application regarde s'il existe une version plus récente, la propose,
 * et n'installe rien sans confirmation. Sans réseau, rien ne se passe et rien ne bloque.
 */
class Maj {
  static final String DEPOT = "kikcreate/equerre", FICHIERS = "https://github.com/" + DEPOT + "/releases/download/";
  static final long HEURE = 3600000L, MAX = 100000000L;
  static String api = "https://api.github.com/repos/" + DEPOT + "/releases/latest";

  final Activity a; volatile boolean occupe, arret;
  Maj(Activity a) { this.a = a; }

  /** Ce qui est publié : numéro de version, adresse du fichier, nouveautés. */
  static class Version { int n; String url, texte; }

  /** null si la publication n'est pas une version d'Équerre utilisable. */
  static Version lire(String json) {
    try {
      JSONObject o = new JSONObject(json); if (o.optBoolean("draft") || o.optBoolean("prerelease")) return null;
      String t = o.getString("tag_name"); if (!t.matches("v[0-9]{1,6}")) return null; Version v = new Version(); v.n = Integer.parseInt(t.substring(1));
      String nom = "Equerre-" + v.n + ".apk"; JSONArray l = o.getJSONArray("assets");
      for (int i = 0; i < l.length(); i++) { JSONObject f = l.getJSONObject(i); if (nom.equals(f.optString("name"))) v.url = f.optString("browser_download_url"); }
      if (v.url == null || !v.url.equals(FICHIERS + t + "/" + nom)) return null;
      v.texte = o.isNull("body") ? "" : o.optString("body").trim(); if (v.texte.length() > 700) v.texte = v.texte.substring(0, 700) + "…"; return v;
    } catch (JSONException e) { return null; }
  }

  SharedPreferences memoire() { return a.getSharedPreferences("maj", Context.MODE_PRIVATE); }
  int actuelle() { try { return a.getPackageManager().getPackageInfo(a.getPackageName(), 0).versionCode; } catch (Exception e) { return Integer.MAX_VALUE; } }

  /** Au plus une recherche toutes les six heures ; une version remise à plus tard est reproposée le lendemain. */
  void chercher() {
    final long t = System.currentTimeMillis(), vu = memoire().getLong("vu", 0); if (occupe || t >= vu && t - vu < 6 * HEURE) return; occupe = true;
    new Thread() { @Override public void run() {
      Version v = null;
      try { ByteArrayOutputStream o = new ByteArrayOutputStream(); copier(api, o, 2000000, null); v = lire(o.toString("UTF-8")); memoire().edit().putLong("vu", t).apply(); } catch (Exception e) { }
      final Version w = v; long plus = memoire().getLong("plus" + (w == null ? 0 : w.n), 0);
      if (w == null || w.n <= actuelle() || t >= plus && t - plus < 24 * HEURE) { occupe = false; return; }
      a.runOnUiThread(new Runnable() { @Override public void run() { proposer(w); } });
    } }.start();
  }

  void proposer(final Version v) {
    if (a.isFinishing() || a.isDestroyed()) { occupe = false; return; }
    DialogInterface.OnClickListener oui = new DialogInterface.OnClickListener() { @Override public void onClick(DialogInterface d, int k) { telecharger(v); } };
    final Runnable non = new Runnable() { @Override public void run() { memoire().edit().putLong("plus" + v.n, System.currentTimeMillis()).apply(); occupe = false; } };
    new AlertDialog.Builder(a).setTitle("Équerre " + v.n + " est disponible").setMessage((v.texte.length() > 0 ? v.texte + "\n\n" : "") + "Vos projets restent sur l’appareil.")
      .setPositiveButton("Mettre à jour", oui).setNegativeButton("Plus tard", new DialogInterface.OnClickListener() { @Override public void onClick(DialogInterface d, int k) { non.run(); } })
      .setOnCancelListener(new DialogInterface.OnCancelListener() { @Override public void onCancel(DialogInterface d) { non.run(); } }).show();
  }

  interface Avance { void a(int pourcent); }

  /** HTTPS seulement, taille limitée ; lève une erreur si le fichier est incomplet. */
  void copier(String url, OutputStream o, long max, Avance av) throws IOException {
    HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection(); c.setConnectTimeout(15000); c.setReadTimeout(30000); c.setRequestProperty("User-Agent", "Equerre"); c.setRequestProperty("Accept", url.equals(api) ? "application/vnd.github+json" : "*/*");
    try {
      if (c.getResponseCode() != 200) throw new IOException("Réponse " + c.getResponseCode()); long total = c.getContentLength(), fait = 0; InputStream i = c.getInputStream(); byte[] b = new byte[65536]; int n;
      while ((n = i.read(b)) > 0) { if (arret) throw new IOException("Arrêté"); if ((fait += n) > max) throw new IOException("Fichier trop gros"); o.write(b, 0, n); if (av != null && total > 0) av.a((int) (fait * 100 / total)); }
      if (total >= 0 && fait != total) throw new IOException("Fichier incomplet");
    } finally { c.disconnect(); }
  }

  void telecharger(final Version v) {
    arret = false; final ProgressDialog d = new ProgressDialog(a); d.setTitle("Équerre " + v.n); d.setMessage("Téléchargement…"); d.setProgressStyle(ProgressDialog.STYLE_HORIZONTAL); d.setMax(100); d.setCanceledOnTouchOutside(false);
    d.setButton(DialogInterface.BUTTON_NEGATIVE, "Annuler", new DialogInterface.OnClickListener() { @Override public void onClick(DialogInterface x, int k) { arret = true; } });
    d.setOnCancelListener(new DialogInterface.OnCancelListener() { @Override public void onCancel(DialogInterface x) { arret = true; } }); d.show();
    new Thread() { @Override public void run() {
      final File f = new File(a.getCacheDir(), "maj.apk"); String faute = null;
      try {
        OutputStream o = new FileOutputStream(f); try { copier(v.url, o, MAX, new Avance() { @Override public void a(int p) { d.setProgress(p); } }); } finally { o.close(); }
        faute = controler(a, f, v.n); if (faute == null && !arret) installer(f);
      } catch (Exception e) { faute = "La mise à jour n’a pas pu être téléchargée. Équerre reste utilisable, réessayez plus tard."; } finally { f.delete(); occupe = false; }
      final String m = arret ? null : faute;
      a.runOnUiThread(new Runnable() { @Override public void run() {
        if (a.isDestroyed()) return; try { d.dismiss(); } catch (Exception e) { }
        if (m != null && !a.isFinishing()) new AlertDialog.Builder(a).setTitle("Mise à jour non installée").setMessage(m).setPositiveButton("Fermer", null).show();
      } });
    } }.start();
  }

  /** Même application, version annoncée et plus récente, même clé de signature. null si tout est bon. */
  static String controler(Context c, File f, int attendue) {
    PackageManager pm = c.getPackageManager(); int k = PackageManager.GET_SIGNATURES | 0x08000000;   // 0x08000000 : GET_SIGNING_CERTIFICATES
    try {
      PackageInfo ici = pm.getPackageInfo(c.getPackageName(), k), neuf = pm.getPackageArchiveInfo(f.getPath(), k);
      if (neuf == null || !c.getPackageName().equals(neuf.packageName)) return "Le fichier reçu n’est pas l’application Équerre. Il a été supprimé.";
      if (neuf.versionCode != attendue || neuf.versionCode <= ici.versionCode) return "Le fichier reçu n’est pas la version annoncée. Il a été supprimé.";
      Set<Signature> x = cles(ici), y = cles(neuf); if (x.isEmpty() || !x.equals(y)) return "Le fichier reçu n’est pas signé avec la clé d’Équerre. Il a été supprimé.";
      return null;
    } catch (Exception e) { return "Le fichier reçu n’a pas pu être vérifié. Il a été supprimé."; }
  }

  static Set<Signature> cles(PackageInfo p) {
    Signature[] s = p.signatures;
    if (s == null || s.length == 0) try { Object i = PackageInfo.class.getField("signingInfo").get(p); s = (Signature[]) i.getClass().getMethod("getApkContentsSigners").invoke(i); } catch (Exception e) { s = null; }
    return s == null ? new HashSet<Signature>() : new HashSet<Signature>(Arrays.asList(s));
  }

  /** Android affiche ensuite sa propre demande de confirmation. */
  void installer(File f) throws IOException {
    PackageInstaller pi = a.getPackageManager().getPackageInstaller(); PackageInstaller.SessionParams p = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL); p.setAppPackageName(a.getPackageName()); p.setSize(f.length());
    int id = pi.createSession(p); PackageInstaller.Session s = pi.openSession(id); boolean ok = false;
    try {
      InputStream i = new FileInputStream(f); try { OutputStream o = s.openWrite("equerre", 0, f.length()); byte[] b = new byte[65536]; int n; while ((n = i.read(b)) > 0) o.write(b, 0, n); s.fsync(o); o.close(); } finally { i.close(); }
      int k = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? 0x02000000 : 0);       // FLAG_MUTABLE : Android y ajoute le résultat
      s.commit(PendingIntent.getBroadcast(a, id, new Intent(a, Recu.class), k).getIntentSender()); ok = true;
    } finally { if (!ok) s.abandon(); s.close(); }
  }

  /** Suite de l'installation : demande de confirmation, ou raison d'un refus. */
  public static class Recu extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) {
      int e = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
      if (e == PackageInstaller.STATUS_PENDING_USER_ACTION) { Intent q = i.getParcelableExtra(Intent.EXTRA_INTENT); if (q != null) try { c.startActivity(q.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); return; } catch (Exception x) { } }
      if (e != PackageInstaller.STATUS_SUCCESS && e != PackageInstaller.STATUS_FAILURE_ABORTED) Toast.makeText(c, "La mise à jour n’a pas pu être installée. Équerre reste utilisable.", Toast.LENGTH_LONG).show();
    }
  }
}
