package id.gua.afgan;

import androidx.annotation.OptIn;
import androidx.media3.common.C;
import androidx.media3.common.util.UnstableApi;
import androidx.media3.exoplayer.source.ShuffleOrder;
import java.util.Arrays;
import java.util.Random;

/**
 * Urutan antrean untuk ExoPlayer yang bisa menyisipkan lagu pada posisi tertentu di dalam urutan acak:
 * "Putar berikutnya" tepat setelah lagu sekarang (mode AT) dan "Tambah ke antrean" di akhir (mode END).
 * Urutan bawaan ExoPlayer menaruh lagu baru di posisi acak, sehingga fitur itu tidak bisa diandalkan
 * saat mode acak aktif.
 *
 * <p>ExoPlayer mengganti objek urutan dengan hasil clone...() setiap kali antrean berubah, maka
 * mode sisip disimpan di objek {@link Mode} yang dipakai bersama semua salinan dan berlaku satu kali
 * (dibaca lalu dikembalikan ke RANDOM oleh cloneAndInsert). Semua metode hanya dipanggil dari
 * main thread.
 */
@OptIn(markerClass = UnstableApi.class)
final class PlayOrder implements ShuffleOrder {
    static final int RANDOM = 0, END = 1, AT = 2;

    /** Mode sisip untuk operasi tambah berikutnya. */
    static final class Mode {
        int kind = RANDOM;
        int position; // hanya untuk AT: posisi di urutan (0 = paling depan)
        PlayOrder current; // salinan terbaru (urutan yang sedang dipakai ExoPlayer)
    }

    private final int[] shuffled;     // indeks lagu di setiap posisi urutan
    private final int[] positionOf;   // posisi urutan dari setiap indeks lagu
    private final Random random;
    private final Mode mode;

    PlayOrder(Mode mode) {
        this(new int[0], new Random(), mode);
    }

    /** Urutan acak baru sepanjang length (dipakai uji unit). */
    static PlayOrder random(int length, long seed, Mode mode) {
        Random r = new Random(seed);
        int[] a = new int[length];
        for (int i = 0; i < length; i++) {
            int swap = r.nextInt(i + 1);
            a[i] = a[swap];
            a[swap] = i;
        }
        return new PlayOrder(a, new Random(r.nextLong()), mode);
    }

    /** Urutan dengan isi yang sudah ditentukan (dipakai uji unit). */
    static PlayOrder of(int[] order, Mode mode) {
        return new PlayOrder(order.clone(), new Random(1), mode);
    }

    private PlayOrder(int[] shuffled, Random random, Mode mode) {
        this.shuffled = shuffled;
        this.random = random;
        this.mode = mode;
        positionOf = new int[shuffled.length];
        for (int i = 0; i < shuffled.length; i++) positionOf[shuffled[i]] = i;
        mode.current = this;
    }

    /** Posisi urutan dari sebuah indeks lagu (dipakai NativePlayer untuk menghitung target AT). */
    int positionOfIndex(int index) {
        return index >= 0 && index < positionOf.length ? positionOf[index] : C.INDEX_UNSET;
    }

    @Override public int getLength() { return shuffled.length; }

    @Override public int getNextIndex(int index) {
        int p = positionOf[index];
        return ++p < shuffled.length ? shuffled[p] : C.INDEX_UNSET;
    }

    @Override public int getPreviousIndex(int index) {
        int p = positionOf[index];
        return --p >= 0 ? shuffled[p] : C.INDEX_UNSET;
    }

    @Override public int getLastIndex() { return shuffled.length > 0 ? shuffled[shuffled.length - 1] : C.INDEX_UNSET; }

    @Override public int getFirstIndex() { return shuffled.length > 0 ? shuffled[0] : C.INDEX_UNSET; }

    @Override public ShuffleOrder cloneAndInsert(int insertionIndex, int insertionCount) {
        int oldLen = shuffled.length;
        int kind = mode.kind, at = mode.position;
        mode.kind = RANDOM; // sekali pakai
        int[] points = new int[insertionCount];
        for (int i = 0; i < insertionCount; i++) {
            if (kind == END) points[i] = oldLen;
            else if (kind == AT) points[i] = Math.max(0, Math.min(oldLen, at));
            else points[i] = random.nextInt(oldLen + 1);
        }
        Arrays.sort(points);
        int[] out = new int[oldLen + insertionCount];
        int o = 0, k = 0;
        for (int i = 0; i < out.length; i++) {
            if (k < insertionCount && o == points[k]) {
                out[i] = insertionIndex + k; // pada titik sisip yang sama urutannya mengikuti indeks
                k++;
            } else {
                int v = shuffled[o++];
                out[i] = v >= insertionIndex ? v + insertionCount : v;
            }
        }
        return new PlayOrder(out, new Random(random.nextLong()), mode);
    }

    @Override public ShuffleOrder cloneAndRemove(int indexFrom, int indexToExclusive) {
        int count = indexToExclusive - indexFrom;
        int[] out = new int[shuffled.length - count];
        int outIdx = 0;
        for (int v : shuffled) {
            if (v >= indexFrom && v < indexToExclusive) continue;
            out[outIdx++] = v >= indexFrom ? v - count : v;
        }
        return new PlayOrder(out, new Random(random.nextLong()), mode);
    }

    @Override public ShuffleOrder cloneAndClear() {
        return new PlayOrder(new int[0], new Random(random.nextLong()), mode);
    }
}
