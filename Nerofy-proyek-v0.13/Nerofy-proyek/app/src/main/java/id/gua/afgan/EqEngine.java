package id.gua.afgan;

import android.content.Context;
import android.content.SharedPreferences;
import android.media.audiofx.AudioEffect;
import android.media.audiofx.BassBoost;
import android.media.audiofx.Equalizer;
import android.media.audiofx.Virtualizer;

/**
 * Equalizer sistem (AudioEffect) yang menempel pada audio session ExoPlayer, ditambah Bass Boost
 * dan Virtualizer (efek ruang 3D). Dipakai hanya dari main thread.
 */
final class EqEngine {
    private static final String PREFS = "eq", KEY = "g", KEY_FX = "fx";
    private final SharedPreferences prefs;
    private Equalizer eq;
    private BassBoost bass;
    private Virtualizer space;
    private float[] gains;
    private int bassAmt, spaceAmt; // 0..1000 (skala strength AudioEffect)

    EqEngine(Context c) {
        prefs = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        gains = load(c);
        int[] fx = loadFx(c);
        bassAmt = fx[0];
        spaceAmt = fx[1];
    }

    static float[] load(Context c) {
        float[] g = new float[5];
        String s = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, "");
        String[] p = s.split(",");
        if (p.length == 5) {
            try { for (int i = 0; i < 5; i++) g[i] = Math.max(-12f, Math.min(12f, Float.parseFloat(p[i]))); }
            catch (NumberFormatException e) { g = new float[5]; }
        }
        return g;
    }

    static void save(Context c, float[] g) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < 5; i++) sb.append(i > 0 ? "," : "").append(g[i]);
        c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY, sb.toString()).apply();
    }

    /** {bass, space}, masing-masing 0..1000. */
    static int[] loadFx(Context c) {
        int[] fx = new int[2];
        try {
            String[] p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY_FX, "0,0").split(",");
            fx[0] = clampFx(Integer.parseInt(p[0]));
            fx[1] = clampFx(Integer.parseInt(p[1]));
        } catch (RuntimeException ignored) { }
        return fx;
    }

    static void saveFx(Context c, int bass, int space) {
        c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY_FX, clampFx(bass) + "," + clampFx(space)).apply();
    }

    private static int clampFx(int v) { return Math.max(0, Math.min(1000, v)); }

    boolean supported() { return eq != null; }

    void attach(int session) {
        release();
        if (session <= 0) return;
        try { eq = new Equalizer(0, session); } catch (RuntimeException e) { eq = null; }
        try { bass = new BassBoost(0, session); } catch (RuntimeException e) { bass = null; }
        try { space = new Virtualizer(0, session); } catch (RuntimeException e) { space = null; }
        apply();
    }

    void set(float[] g) {
        gains = g;
        apply();
    }

    /** bass dan space 0..1000. */
    void setFx(int bass, int space) {
        bassAmt = clampFx(bass);
        spaceAmt = clampFx(space);
        apply();
    }

    private void apply() {
        try {
            if (eq != null) {
                if (EqMath.isFlat(gains)) {
                    eq.setEnabled(false);
                } else {
                    short[] range = eq.getBandLevelRange();
                    short n = eq.getNumberOfBands();
                    for (short b = 0; b < n; b++) {
                        float hz = eq.getCenterFreq(b) / 1000f; // milliHertz -> Hz
                        eq.setBandLevel(b, (short) EqMath.levelMb(hz, gains, range[0], range[1]));
                    }
                    eq.setEnabled(true);
                }
            }
            if (bass != null) {
                boolean on = bassAmt > 0 && bass.getStrengthSupported();
                if (on) bass.setStrength((short) bassAmt);
                bass.setEnabled(on);
            }
            if (space != null) {
                boolean on = spaceAmt > 0 && space.getStrengthSupported();
                if (on) space.setStrength((short) spaceAmt);
                space.setEnabled(on);
            }
        } catch (RuntimeException ignored) { /* efek hilang saat session berganti; attach berikutnya menerapkan ulang */ }
    }

    void release() {
        releaseEffect(eq); eq = null;
        releaseEffect(bass); bass = null;
        releaseEffect(space); space = null;
    }

    private static void releaseEffect(AudioEffect effect) {
        if (effect == null) return;
        try { effect.release(); } catch (RuntimeException ignored) { }
    }
}
