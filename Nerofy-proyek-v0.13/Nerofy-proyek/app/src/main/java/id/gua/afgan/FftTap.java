package id.gua.afgan;

import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.util.Arrays;

/**
 * Analisis spektrum untuk visualizer: PCM (8/16/24/32-bit, float; little/big endian) diubah menjadi
 * 24 pita frekuensi logaritmik (35 Hz - 16 kHz) plus level keseluruhan. Murni Java tanpa Android
 * supaya bisa diuji di JVM. feed() dipanggil dari thread pemutaran (lihat TapSink); pembaca lain
 * mengambil snapshot lewat bands() dan level().
 */
final class FftTap {
    static final int N = 1024;          // ukuran FFT (~23 ms pada 44,1 kHz)
    static final int BANDS = 24;
    static final float F_MIN = 35f, F_MAX = 16000f;

    // Nilai encoding PCM sama dengan androidx.media3.common.C (ditulis ulang agar kelas ini mandiri).
    static final int PCM_8BIT = 1, PCM_16BIT = 2, PCM_FLOAT = 4, PCM_24BIT = 21, PCM_32BIT = 22;
    static final int PCM_16BIT_BE = 0x10000000, PCM_24BIT_BE = 0x50000000, PCM_32BIT_BE = 0x60000000;

    private static final float FLOOR_DB = -72f;      // level pita terendah yang masih terlihat
    private static final float TILT_DB_PER_OCT = 1.5f; // musik cenderung turun ke arah tinggi; sedikit diratakan
    private static final float ATTACK = 0.55f, RELEASE = 0.12f;
    private static final float LEVEL_FLOOR_DB = -50f;

    private static final float[] WIN = new float[N];
    private static final float[] COS = new float[N / 2];
    private static final float[] SIN = new float[N / 2];
    private static final int[] REV = new int[N];
    static {
        int bits = Integer.numberOfTrailingZeros(N);
        for (int i = 0; i < N; i++) {
            WIN[i] = 0.5f - 0.5f * (float) Math.cos(2 * Math.PI * i / N); // jendela Hann
            int r = 0;
            for (int b = 0; b < bits; b++) r = (r << 1) | ((i >> b) & 1);
            REV[i] = r;
        }
        for (int k = 0; k < N / 2; k++) {
            COS[k] = (float) Math.cos(2 * Math.PI * k / N);
            SIN[k] = (float) Math.sin(2 * Math.PI * k / N);
        }
    }
    private static final float WIN_SUM = sum(WIN);

    private final float[] buf = new float[N];
    private final float[] re = new float[N];
    private final float[] im = new float[N];
    private final float[] band = new float[BANDS];
    private final float[] acc = new float[BANDS];
    private final float[] tilt = new float[BANDS];
    private final int[] binBand = new int[N / 2];
    private volatile float[] out = new float[BANDS];
    private volatile int outLevel;
    private int filled, rate = -1;
    private float winSumSq, level;

    /** Pita tempat sebuah frekuensi berada (0..BANDS-1); juga dipakai uji unit. */
    static int bandOf(float hz) {
        double t = Math.log(Math.max(F_MIN, Math.min(F_MAX, hz)) / F_MIN) / Math.log(F_MAX / F_MIN);
        return (int) Math.min(BANDS - 1, Math.floor(t * BANDS));
    }

    /** Banyak byte per sampel untuk satu kanal; 0 bila encoding tidak dikenal. */
    static int bytesPerSample(int encoding) {
        switch (encoding) {
            case PCM_8BIT: return 1;
            case PCM_16BIT:
            case PCM_16BIT_BE: return 2;
            case PCM_24BIT:
            case PCM_24BIT_BE: return 3;
            case PCM_32BIT:
            case PCM_32BIT_BE:
            case PCM_FLOAT: return 4;
            default: return 0;
        }
    }

    /** Membaca satu sampel (-1..1) pada offset byte tertentu. */
    static float decode(ByteBuffer b, int off, int encoding) {
        switch (encoding) {
            case PCM_8BIT: return (b.get(off) & 0xFF) / 128f - 1f;
            case PCM_16BIT: return b.getShort(off) / 32768f;
            case PCM_16BIT_BE: return (short) (((b.get(off) & 0xFF) << 8) | (b.get(off + 1) & 0xFF)) / 32768f;
            case PCM_24BIT: {
                int v = (b.get(off) & 0xFF) | (b.get(off + 1) & 0xFF) << 8 | (b.get(off + 2) & 0xFF) << 16;
                return (v << 8) / 2147483648f;
            }
            case PCM_24BIT_BE: {
                int v = (b.get(off + 2) & 0xFF) | (b.get(off + 1) & 0xFF) << 8 | (b.get(off) & 0xFF) << 16;
                return (v << 8) / 2147483648f;
            }
            case PCM_32BIT: return b.getInt(off) / 2147483648f;
            case PCM_32BIT_BE: return Integer.reverseBytes(b.getInt(off)) / 2147483648f;
            case PCM_FLOAT: return clamp(Float.intBitsToFloat(b.getInt(off)));
            default: return 0f;
        }
    }

    private static float clamp(float v) { return v > 1f ? 1f : (v < -1f ? -1f : v); }

    private static float sum(float[] a) { float s = 0; for (float v : a) s += v; return s; }

    /** Kosongkan keadaan (dipanggil saat lagu berganti / buffer dibuang). */
    void reset() {
        filled = 0;
        level = 0;
        Arrays.fill(band, 0);
        out = new float[BANDS];
        outLevel = 0;
    }

    /** Salinan 24 pita, tiap nilai 0..1. */
    float[] bands() { return out.clone(); }

    /** 24 pita sebagai 0..100 dalam satu string ringkas untuk dikirim ke JS, mis. "0,12,90". */
    String packed() {
        float[] b = out;
        StringBuilder sb = new StringBuilder(BANDS * 3);
        for (int i = 0; i < BANDS; i++) {
            if (i > 0) sb.append(',');
            sb.append(Math.round(b[i] * 100));
        }
        return sb.toString();
    }

    /** Level keseluruhan 0..100. */
    int level() { return outLevel; }

    /**
     * Makan PCM: posisi..limit berisi frame utuh (frame = semua kanal). Posisi dan limit buffer
     * tidak diubah. encoding memakai konstanta PCM_* di kelas ini, sampleRate dalam Hz.
     */
    void feed(ByteBuffer pcm, int bytesPerFrame, int encoding, int sampleRate) {
        int bs = bytesPerSample(encoding);
        if (bytesPerFrame <= 0 || bs <= 0 || bytesPerFrame % bs != 0 || sampleRate <= 0) return;
        if (sampleRate != rate) mapBands(sampleRate);
        int channels = bytesPerFrame / bs;
        ByteBuffer b = pcm.duplicate().order(ByteOrder.nativeOrder()); // PCM ExoPlayer = urutan byte mesin
        int end = b.position() + (b.remaining() / bytesPerFrame) * bytesPerFrame;
        int i = b.position();
        float sumSq = 0;
        while (i < end) {
            float m = 0;
            for (int c = 0; c < channels; c++) m += decode(b, i + c * bs, encoding);
            float v = channels == 1 ? m : m / channels;
            buf[filled++] = v;
            sumSq += v * v;
            i += bytesPerFrame;
            if (filled == N) {
                analyze(sumSq / N);
                filled = 0;
                sumSq = 0;
            }
        }
    }

    private void mapBands(int sampleRate) {
        rate = sampleRate;
        for (int k = 1; k < N / 2; k++) binBand[k] = bandOf((float) k * sampleRate / N);
        for (int i = 0; i < BANDS; i++) {
            double f0 = F_MIN * Math.pow(F_MAX / F_MIN, i / (double) BANDS);
            double f1 = F_MIN * Math.pow(F_MAX / F_MIN, (i + 1) / (double) BANDS);
            tilt[i] = (float) (TILT_DB_PER_OCT * Math.log(Math.sqrt(f0 * f1) / 1000.0) / Math.log(2));
        }
        winSumSq = WIN_SUM * WIN_SUM;
    }

    private void analyze(float meanSq) {
        for (int i = 0; i < N; i++) { re[i] = buf[i] * WIN[i]; im[i] = 0; }
        fft();
        Arrays.fill(acc, 0);
        for (int k = 1; k < N / 2; k++) {
            int b = binBand[k];
            acc[b] += re[k] * re[k] + im[k] * im[k];
        }
        for (int b = 0; b < BANDS; b++) {
            if (acc[b] <= 0) continue;
            // Daya pita = jumlah daya semua bin di pita itu. Sine skala penuh (0 dBFS) pada pita
            // ini menghasilkan 0 dB; musik yang spektrumnya merah (turun 3 dB/oktaf) tampil hampir rata.
            float db = (float) (10 * Math.log10(4.0 * acc[b] / winSumSq)) + tilt[b];
            float v = db <= FLOOR_DB ? 0 : Math.min(1, (db - FLOOR_DB) / -FLOOR_DB);
            float cur = band[b];
            band[b] = v > cur ? cur + (v - cur) * ATTACK : cur + (v - cur) * RELEASE;
        }
        float ldb = meanSq <= 0 ? LEVEL_FLOOR_DB : (float) (20 * Math.log10(Math.sqrt(meanSq)));
        float lv = Math.min(1, Math.max(0, (ldb - LEVEL_FLOOR_DB) / -LEVEL_FLOOR_DB));
        level = lv > level ? level + (lv - level) * 0.5f : level + (lv - level) * 0.1f;
        publish();
    }

    private void publish() {
        float[] snap = new float[BANDS];
        for (int i = 0; i < BANDS; i++) snap[i] = Math.round(band[i] * 100) / 100f;
        out = snap;
        outLevel = Math.round(level * 100);
    }

    /** FFT radix-2 di tempat. Masukan di re/im (im = 0), keluaran spektrum di re/im. */
    private void fft() {
        for (int i = 0; i < N; i++) {
            int j = REV[i];
            if (j > i) {
                float t = re[i]; re[i] = re[j]; re[j] = t;
                t = im[i]; im[i] = im[j]; im[j] = t;
            }
        }
        for (int len = 2; len <= N; len <<= 1) {
            int half = len >> 1, step = N / len;
            for (int i = 0; i < N; i += len) {
                for (int j = 0; j < half; j++) {
                    int k = j * step;
                    float c = COS[k], s = -SIN[k]; // faktor e^(-2*pi*i*k/N)
                    int a = i + j, b = a + half;
                    float xr = re[b] * c - im[b] * s;
                    float xi = re[b] * s + im[b] * c;
                    re[b] = re[a] - xr; im[b] = im[a] - xi;
                    re[a] += xr; im[a] += xi;
                }
            }
        }
    }
}
