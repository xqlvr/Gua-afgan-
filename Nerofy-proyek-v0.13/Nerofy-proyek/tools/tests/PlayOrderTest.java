package id.gua.afgan;

import androidx.media3.common.C;
import androidx.media3.exoplayer.source.ShuffleOrder;

/** Uji unit PlayOrder di JVM (tanpa Android): simulasi cara ExoPlayer memakai ShuffleOrder. */
public class PlayOrderTest {
    static int fails = 0;
    static final int UNSET = C.INDEX_UNSET;

    static void ok(String name, boolean cond, String detail) {
        System.out.println((cond ? "OK   " : "GAGAL ") + name + (cond ? "" : "  -> " + detail));
        if (!cond) fails++;
    }

    /** Menelusuri urutan dari awal seperti Timeline ExoPlayer (getFirstIndex lalu getNextIndex berulang). */
    static String walk(ShuffleOrder o) {
        StringBuilder sb = new StringBuilder();
        int i = o.getFirstIndex(), guard = 0;
        while (i != UNSET && guard++ <= o.getLength()) {
            if (sb.length() > 0) sb.append(' ');
            sb.append(i);
            int next = o.getNextIndex(i);
            if (next == UNSET) break;
            if (o.getPreviousIndex(next) != i) return "INKONSISTEN di " + next; // maju dan mundur harus cocok
            i = next;
        }
        return sb.toString();
    }

    static PlayOrder next(PlayOrder o, PlayOrder.Mode m, int cur, int insertionIndex, int count) {
        m.kind = PlayOrder.AT;
        m.position = o.positionOfIndex(cur) + 1;
        return (PlayOrder) o.cloneAndInsert(insertionIndex, count);
    }

    public static void main(String[] args) {
        PlayOrder.Mode m = new PlayOrder.Mode();
        final String base = "3 0 5 1 4 2";
        int cur = 3;

        // 1) urutan yang sudah ditentukan: telusur lengkap dan konsisten dua arah
        PlayOrder o = PlayOrder.of(new int[]{3, 0, 5, 1, 4, 2}, m);
        ok("telusur urutan lengkap", walk(o).equals(base), walk(o));
        ok("next/prev dasar", o.getNextIndex(3) == 0 && o.getPreviousIndex(0) == 3 && o.getFirstIndex() == 3 && o.getLastIndex() == 2, "");
        ok("ujung urutan = INDEX_UNSET", o.getNextIndex(2) == UNSET && o.getPreviousIndex(3) == UNSET, "");
        ok("positionOfIndex", o.positionOfIndex(3) == 0 && o.positionOfIndex(0) == 1 && o.positionOfIndex(2) == 5 && o.positionOfIndex(9) == UNSET, "");

        // 2) urutan acak: permutasi lengkap, dan dua seed berbeda memberi urutan berbeda
        PlayOrder r1 = PlayOrder.random(40, 7, m), r2 = PlayOrder.random(40, 8, m);
        String w1 = walk(r1), w2 = walk(r2);
        boolean perm = true;
        boolean[] seen = new boolean[40];
        for (String p : w1.split(" ")) seen[Integer.parseInt(p)] = true;
        for (boolean s : seen) perm &= s;
        ok("acak: 40 lagu membentuk permutasi lengkap", perm && w1.split(" ").length == 40, w1);
        ok("acak: seed berbeda -> urutan berbeda", !w1.equals(w2), "");

        // 3) membangun antrean satu per satu seperti setMediaItems (cloneAndInsert berulang) tetap permutasi
        PlayOrder built = new PlayOrder(m);
        for (int i = 0; i < 5; i++) built = (PlayOrder) built.cloneAndInsert(i, 1);
        ok("susun satu-satu: 5 lagu lengkap", walk(built).split(" ").length == 5 && !walk(built).contains("INKONSISTEN"), walk(built));

        // 4) "Putar berikutnya" saat acak: lagu baru tepat setelah lagu sekarang
        PlayOrder b = next(o, m, cur, 6, 1);
        ok("putar berikutnya: 6 tepat setelah lagu sekarang (3)", b.getNextIndex(3) == 6 && walk(b).equals("3 6 0 5 1 4 2"), walk(b));
        ok("putar berikutnya: lagu yang tadi berikutnya (0) ikut di belakang", b.getNextIndex(6) == 0, walk(b));
        ok("putar berikutnya: posisi lagu sekarang tidak bergeser", b.positionOfIndex(3) == o.positionOfIndex(3), "");
        ok("mode sisip hanya berlaku satu kali", m.kind == PlayOrder.RANDOM, "kind = " + m.kind);

        // 5) dua "putar berikutnya" lagi: yang terakhir ditambah diputar lebih dulu (LIFO)
        PlayOrder c = next(next(b, m, cur, 7, 1), m, cur, 8, 1);
        ok("LIFO: 3 -> 8 -> 7 -> 6 -> 0", walk(c).equals("3 8 7 6 0 5 1 4 2"), walk(c));

        // 6) "Tambah ke antrean": lagu baru di paling akhir
        m.kind = PlayOrder.END;
        PlayOrder d = (PlayOrder) c.cloneAndInsert(9, 1);
        ok("tambah ke antrean: 9 paling akhir", d.getLastIndex() == 9 && walk(d).equals("3 8 7 6 0 5 1 4 2 9"), walk(d));
        ok("tambah ke antrean: lagu setelah lagu sekarang tidak berubah", d.getNextIndex(3) == 8, walk(d));
        ok("mode END juga sekali pakai", m.kind == PlayOrder.RANDOM, "kind = " + m.kind);

        // 7) beberapa lagu sekaligus: AT berurutan sesudah lagu sekarang, END berurutan di akhir
        PlayOrder e = next(d, m, cur, 10, 3);
        ok("3 lagu sekaligus sesudah sekarang, urut 10,11,12", walk(e).equals("3 10 11 12 8 7 6 0 5 1 4 2 9"), walk(e));
        m.kind = PlayOrder.END;
        PlayOrder f = (PlayOrder) e.cloneAndInsert(13, 2);
        ok("2 lagu sekaligus di akhir, urut 13,14", walk(f).equals("3 10 11 12 8 7 6 0 5 1 4 2 9 13 14"), walk(f));

        // 8) posisi AT di luar rentang dijepit ke akhir, tidak crash
        m.kind = PlayOrder.AT;
        m.position = 999;
        PlayOrder g = (PlayOrder) f.cloneAndInsert(15, 1);
        ok("AT posisi terlalu besar -> paling akhir", g.getLastIndex() == 15 && g.getNextIndex(14) == 15, walk(g));

        // 9) hapus di depan antrean: indeks bergeser, lagu "berikutnya" tetap mengikuti lagu sekarang
        //    (indeks playlist 0 dan 1 dihapus; 3 -> 1, 10 -> 8, dst.)
        PlayOrder h = (PlayOrder) g.cloneAndRemove(0, 2);
        ok("hapus 2 lagu di depan: panjang berkurang 2", h.getLength() == g.getLength() - 2, "panjang " + h.getLength());
        ok("hapus di depan: lagu berikutnya tetap yang disisipkan tadi", h.getNextIndex(1) == 8 && walk(h).equals("1 8 9 10 6 5 4 3 2 0 7 11 12 13"), walk(h));
        ok("hapus: masih permutasi lengkap", !walk(h).contains("INKONSISTEN") && walk(h).split(" ").length == h.getLength(), walk(h));

        // 10) hapus lagu sekarang sendiri: urutan tetap konsisten
        PlayOrder h2 = (PlayOrder) h.cloneAndRemove(1, 2);
        ok("hapus lagu sekarang: permutasi lengkap", !walk(h2).contains("INKONSISTEN") && walk(h2).split(" ").length == h2.getLength(), walk(h2));

        // 11) setMediaItems penuh: bersihkan lalu isi ulang
        PlayOrder k = (PlayOrder) h.cloneAndRemove(0, h.getLength());
        ok("kosong: panjang 0 dan tidak ada indeks", k.getLength() == 0 && k.getFirstIndex() == UNSET && k.getLastIndex() == UNSET, "panjang " + k.getLength());
        k = (PlayOrder) k.cloneAndInsert(0, 4);
        ok("isi ulang 4 lagu: lengkap", walk(k).split(" ").length == 4, walk(k));
        ok("cloneAndClear mengembalikan PlayOrder kosong", ((PlayOrder) k.cloneAndClear()).getLength() == 0, "");

        // 12) mode dipakai bersama semua salinan
        PlayOrder k2 = (PlayOrder) k.cloneAndInsert(4, 1);
        m.kind = PlayOrder.END;
        PlayOrder k3 = (PlayOrder) k2.cloneAndInsert(5, 1);
        ok("mode dibagi semua salinan: 5 di akhir", k3.getLastIndex() == 5, walk(k3));
        ok("mode menyimpan salinan terbaru", m.current == k3 && m.current.positionOfIndex(5) == k3.positionOfIndex(5), m.current == k3 ? "ok" : "bukan k3");

        System.out.println(fails == 0 ? "PLAY ORDER: SEMUA LULUS" : "PLAY ORDER: " + fails + " GAGAL");
        System.exit(fails == 0 ? 0 : 1);
    }
}
