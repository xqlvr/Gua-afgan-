package id.gua.afgan;

import java.nio.ByteBuffer;
import java.nio.ByteOrder;

/** Uji unit FftTap tanpa Android: jalankan dengan run_tests.sh. */
public class FftTapTest {
    static int fails = 0;

    static void ok(String name, boolean cond, String detail) {
        System.out.println((cond ? "OK   " : "GAGAL ") + name + (cond ? "" : "  -> " + detail));
        if (!cond) fails++;
    }

    /**Buffer PCM stereo/mono berisi nada murni amp*sin(2*pi*hz*t). */
    static ByteBuffer tone(int rate, int hz, int encoding, int channels, float amp) {
        int frames = FftTap.N * 8 + 7; // 8 blok penuh + sisa, agar penghalusan stabil
        int bs = FftTap.bytesPerSample(encoding);
        ByteBuffer b = ByteBuffer.allocate(frames * channels * bs).order(ByteOrder.nativeOrder());
        for (int i = 0; i < frames; i++) {
            float v = amp * (float) Math.sin(2 * Math.PI * hz * i / rate);
            for (int c = 0; c < channels; c++) put(b, encoding, v);
        }
        b.flip();
        return b;
    }

    static void put(ByteBuffer b, int encoding, float v) {
        switch (encoding) {
            case FftTap.PCM_16BIT: b.putShort((short) Math.round(v * 32767)); break;
            case FftTap.PCM_16BIT_BE: { int x = Math.round(v * 32767); b.put((byte) (x >> 8)).put((byte) x); break; }
            case FftTap.PCM_24BIT: { int x = Math.round(v * 8388607); b.put((byte) x).put((byte) (x >> 8)).put((byte) (x >> 16)); break; }
            case FftTap.PCM_32BIT: b.putInt(Math.round(v * 2147483647f)); break;
            case FftTap.PCM_FLOAT: b.putFloat(v); break;
            default: throw new IllegalArgumentException("encoding " + encoding);
        }
    }

    static int peak(float[] bands) {
        int p = 0;
        for (int i = 1; i < bands.length; i++) if (bands[i] > bands[p]) p = i;
        return p;
    }

    static float sum(float[] bands) { float s = 0; for (float v : bands) s += v; return s; }

    static FftTap run(ByteBuffer pcm, int encoding, int channels, int rate) {
        FftTap t = new FftTap();
        t.feed(pcm, FftTap.bytesPerSample(encoding) * channels, encoding, rate);
        return t;
    }

    public static void main(String[] args) {
        int enc16 = FftTap.PCM_16BIT, ch = 2, rate = 44100;
        int b1k = FftTap.bandOf(1000f), b60 = FftTap.bandOf(60f), b8k = FftTap.bandOf(8000f);
        ok("pita 1 kHz = 13", b1k == 13, "dapat " + b1k);
        ok("pita 60 Hz = 2", b60 == 2, "dapat " + b60);
        ok("pita 8 kHz = 21", b8k == 21, "dapat " + b8k);
        ok("frekuensi di luar rentang dijepit ke pita ujung",
                FftTap.bandOf(10f) == 0 && FftTap.bandOf(30000f) == FftTap.BANDS - 1, "");

        // 1) nada 1 kHz skala penuh: puncak di pita 1 kHz, tinggi
        FftTap t1 = run(tone(rate, 1000, enc16, ch, 1f), enc16, ch, rate);
        float[] f1 = t1.bands();
        ok("nada 1 kHz: puncak di pita 13", peak(f1) == 13, "puncak di " + peak(f1));
        ok("nada 1 kHz skala penuh: level pita > 0.95", f1[13] > 0.95f, "level " + f1[13]);
        ok("nada 1 kHz: pita jauh rendah (< 0.06)", f1[2] < 0.06f && f1[20] < 0.06f, "bass " + f1[2] + " tinggi " + f1[20]);
        ok("nada 1 kHz: level keseluruhan > 90", t1.level() > 90, "level " + t1.level());

        // 2) hening: semua nol
        ByteBuffer silence = ByteBuffer.allocate(FftTap.N * 2 * ch * 2);
        FftTap ts = run(silence, enc16, ch, rate);
        ok("hening: jumlah semua pita = 0", sum(ts.bands()) == 0, "jumlah " + sum(ts.bands()));
        ok("hening: level = 0", ts.level() == 0, "level " + ts.level());

        // 3) -6 dB: lebih rendah dari skala penuh tetapi masih tinggi
        FftTap t6 = run(tone(rate, 1000, enc16, ch, 0.5f), enc16, ch, rate);
        float l6 = t6.bands()[13];
        ok("nada -6 dB: 0.85 < pita 13 < 0.97", l6 > 0.85f && l6 < 0.97f, "level " + l6);

        // 4) bass: nada 60 Hz puncaknya di daerah bass (pita 0-4; resolusi FFT di bawah 100 Hz
        //    lebih lebar daripada satu pita, jadi energinya menyebar ke beberapa pita bass)
        FftTap tb = run(tone(rate, 60, enc16, ch, 0.9f), enc16, ch, rate);
        ok("nada 60 Hz: puncak di pita bass 0-4", peak(tb.bands()) <= 4, "puncak di " + peak(tb.bands()));
        ok("nada 60 Hz: pita tinggi rendah (< 0.05)", tb.bands()[13] < 0.05f, "pita 13 = " + tb.bands()[13]);

        // 5) float, 24-bit, 32-bit, big-endian dan mono: puncak sama, level hampir sama
        int[][] encs = {{FftTap.PCM_FLOAT, 2}, {FftTap.PCM_24BIT, 2}, {FftTap.PCM_32BIT, 2},
                {FftTap.PCM_16BIT, 1}, {FftTap.PCM_16BIT_BE, 2}};
        for (int[] e : encs) {
            FftTap t = run(tone(rate, 1000, e[0], e[1], 1f), e[0], e[1], rate);
            float v = t.bands()[13];
            ok("encoding " + e[0] + " kanal " + e[1] + ": puncak pita 13, level > 0.95",
                    peak(t.bands()) == 13 && v > 0.95f, "puncak " + peak(t.bands()) + " level " + v);
        }
        // decoding langsung: -0.5 pada tiap encoding
        for (int enc : new int[]{FftTap.PCM_16BIT, FftTap.PCM_16BIT_BE, FftTap.PCM_24BIT, FftTap.PCM_32BIT, FftTap.PCM_FLOAT}) {
            ByteBuffer b = tone(8000, 1000, enc, 1, 0.5f);
            float best = 0;
            for (int off = 0; off + FftTap.bytesPerSample(enc) <= b.limit(); off += FftTap.bytesPerSample(enc)) {
                float v = FftTap.decode(b, off, enc);
                if (Math.abs(Math.abs(v) - 0.5f) < Math.abs(Math.abs(best) - 0.5f)) best = v;
            }
            ok("decode " + enc + ": sampel mendekati +-0.5", Math.abs(Math.abs(best) - 0.5f) < 0.001f, "terdekat " + best);
        }

        // 6) feed tidak mengubah posisi/limit buffer dan menangani encoding tak dikenal
        ByteBuffer src = tone(rate, 1000, enc16, ch, 1f);
        int pos = src.position(), lim = src.limit();
        new FftTap().feed(src, 4, enc16, rate);
        ok("feed: posisi dan limit buffer tidak berubah", src.position() == pos && src.limit() == lim,
                "posisi " + src.position() + "/" + pos);
        new FftTap().feed(src, 4, 12345, rate); // tidak melempar exception
        ok("feed: encoding tak dikenal diabaikan", true, "");
        FftTap tq = new FftTap();
        tq.feed(tone(rate, 1000, enc16, ch, 1f), 4, enc16, rate);
        String packed = tq.packed();
        ok("packed(): 24 angka 0..100", packed.split(",").length == 24 && !packed.contains("-"), packed);

        // 7) reset mengosongkan
        tq.reset();
        ok("reset: pita dan level kembali nol", sum(tq.bands()) == 0 && tq.level() == 0, "");

        System.out.println(fails == 0 ? "FFT TAP: SEMUA LULUS" : "FFT TAP: " + fails + " GAGAL");
        System.exit(fails == 0 ? 0 : 1);
    }
}
