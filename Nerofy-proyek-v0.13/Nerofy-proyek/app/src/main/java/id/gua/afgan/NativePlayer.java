package id.gua.afgan;

import android.content.Context;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import androidx.annotation.Nullable;
import androidx.media3.common.C;
import androidx.media3.common.MediaItem;
import androidx.media3.common.MediaMetadata;
import androidx.media3.common.PlaybackException;
import androidx.media3.common.PlaybackParameters;
import androidx.media3.common.Player;
import androidx.media3.common.Timeline;
import androidx.media3.exoplayer.ExoPlayer;
import java.util.ArrayList;
import java.util.Collections;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Jembatan Activity -> ExoPlayer di PlaybackService (satu proses, tanpa IPC, sehingga antrean ribuan lagu murah).
 * Semua method harus dipanggil dari main thread. Status dikirim ke JS sebagai event lewat Sink.
 */
final class NativePlayer {
    interface Sink { void emit(org.json.JSONObject o); }

    private static final int MAX_ERROR_STREAK = 5;
    /** Batas jumlah lagu "berikutnya" yang dikirim ke JS setiap kali antrean berubah. */
    private static final int ORDER_LIMIT = 400;
    private static final long VU_INTERVAL = 50; // ms; ~20 kali per detik

    private final Context ctx;
    private final MusicLibrary lib;
    private final Sink sink;
    private final Handler h = new Handler(Looper.getMainLooper());
    private ExoPlayer player;
    private boolean visible;
    private IslandOverlay island;
    private int errStreak;

    private final Player.Listener listener = new Player.Listener() {
        @Override public void onMediaItemTransition(@Nullable MediaItem item, int reason) {
            if (item != null) sink.emit(MainActivity.ev("tr", "id", parse(item.mediaId), "sid", item.mediaId));
            pushIsland();
        }
        @Override public void onIsPlayingChanged(boolean playing) {
            if (playing) errStreak = 0;
            pushIsland();
            state();
            tick();
        }
        @Override public void onPlaybackStateChanged(int s) { state(); }
        @Override public void onTimelineChanged(Timeline timeline, int reason) {
            if (reason == Player.TIMELINE_CHANGE_REASON_PLAYLIST_CHANGED) pushOrder();
        }
        @Override public void onPlayerError(PlaybackException e) { handleError(); }
    };

    private final Runnable ticker = new Runnable() {
        @Override public void run() {
            ExoPlayer p = player;
            if (p == null || !visible || !p.isPlaying()) return;
            pos(p);
            h.postDelayed(this, 500);
        }
    };

    /** Visualizer: kirim spektrum + level ke JS selagi layar aktif dan lagu diputar. */
    private final Runnable vuTicker = new Runnable() {
        @Override public void run() {
            ExoPlayer p = player;
            FftTap tap = PlaybackService.spectrum();
            if (p == null || tap == null || !visible || !p.isPlaying()) return;
            sink.emit(MainActivity.ev("vu", "b", tap.packed(), "l", tap.level()));
            h.postDelayed(this, VU_INTERVAL);
        }
    };

    NativePlayer(Context appCtx, MusicLibrary lib, Sink sink) {
        this.ctx = appCtx; this.lib = lib; this.sink = sink;
    }

    private static long parse(String s) { try { return Long.parseLong(s); } catch (RuntimeException e) { return -1; } }

    static float clampSpeed(double s) { return (float) Math.max(0.5, Math.min(2.0, s)); }
    static float clampPitch(double p) { return (float) Math.max(0.5, Math.min(2.0, p)); }

    /* ---------- koneksi ke service ---------- */

    private void attach(ExoPlayer p) {
        if (player == p) return;
        if (player != null) { try { player.removeListener(listener); } catch (RuntimeException ignored) { } }
        player = p;
        p.addListener(listener);
        sink.emit(MainActivity.ev("eq", "ok", PlaybackService.eqSupported()));
    }

    /** Jalankan r saat player siap (menyalakan service jika perlu). */
    private void ensure(Runnable r) {
        ExoPlayer cur = PlaybackService.playerOrNull();
        if (cur != null) { attach(cur); r.run(); return; }
        PlaybackService.start(ctx, p -> { attach(p); r.run(); });
    }

    void setIsland(IslandOverlay i) { island = i; }

    private void pushIsland() {
        IslandOverlay i = island;
        ExoPlayer p = player;
        if (i == null || p == null) return;
        MediaItem m = p.getCurrentMediaItem();
        if (m == null) return;
        MediaMetadata md = m.mediaMetadata;
        String t = md.title == null ? "" : md.title.toString();
        String a = md.artist == null ? "" : md.artist.toString();
        String img = md.artworkUri == null ? "" : md.artworkUri.toString();
        i.update(t, a, img, p.isPlaying());
    }

    void setVisible(boolean v) {
        visible = v;
        if (v && player != null) { state(); pos(player); }
        tick();
    }

    void release() {
        h.removeCallbacksAndMessages(null);
        if (player != null) { try { player.removeListener(listener); } catch (RuntimeException ignored) { } player = null; }
    }

    /* ---------- perintah dari JS ---------- */

    void play(String idsJson, String startId, boolean shuffle, int repeat, double speed, double pitch) {
        ensure(() -> {
            try {
                JSONArray a = new JSONArray(idsJson);
                ArrayList<MediaItem> items = new ArrayList<>(a.length());
                int start = 0;
                for (int i = 0; i < a.length(); i++) {
                    MusicLibrary.Track t = lib.get(a.getLong(i));
                    if (t == null) continue; // lagu sudah dihapus dari penyimpanan
                    if (String.valueOf(t.id).equals(startId)) start = items.size();
                    items.add(item(t));
                }
                if (items.isEmpty()) {
                    sink.emit(MainActivity.ev("nerr", "msg", "Lagu tidak ditemukan di perangkat.", "final", true));
                    return;
                }
                start(items, start, shuffle, repeat, speed, pitch);
            } catch (JSONException e) {
                sink.emit(MainActivity.ev("nerr", "msg", "Antrean tidak valid.", "final", true));
            }
        });
    }

    /** Putar daftar lagu online (stream https). json: [{id,url,title,artist,img}]. */
    void playUrls(String json, String startId, boolean shuffle, int repeat, double speed, double pitch) {
        ensure(() -> {
            ArrayList<MediaItem> items = onlineItems(json);
            if (items.isEmpty()) {
                sink.emit(MainActivity.ev("nerr", "msg", "Lagu tidak punya alamat stream yang valid.", "final", true));
                return;
            }
            int start = 0;
            for (int i = 0; i < items.size(); i++) if (items.get(i).mediaId.equals(startId)) start = i;
            start(items, start, shuffle, repeat, speed, pitch);
        });
    }

    private void start(ArrayList<MediaItem> items, int start, boolean shuffle, int repeat, double speed, double pitch) {
        ExoPlayer p = player;
        errStreak = 0;
        p.setShuffleModeEnabled(shuffle);
        p.setRepeatMode(repeat);
        p.setPlaybackParameters(new PlaybackParameters(clampSpeed(speed), clampPitch(pitch)));
        p.setMediaItems(items, start, C.TIME_UNSET);
        p.prepare();
        p.play();
    }

    /** json -> MediaItem lagu lokal ({local:true,id}) atau lagu online ({id,url https}). */
    private ArrayList<MediaItem> onlineItems(String json) {
        ArrayList<MediaItem> items = new ArrayList<>();
        if (json == null) return items;
        try {
            JSONArray a = new JSONArray(json);
            for (int i = 0; i < a.length(); i++) {
                JSONObject o = a.getJSONObject(i);
                String url = o.optString("url", "");
                String id = o.optString("id", "");
                if (o.optBoolean("local")) {
                    MusicLibrary.Track t = lib.get(o.optLong("id", -1));
                    if (t != null) items.add(item(t).buildUpon().setMediaId(id.isEmpty() ? String.valueOf(t.id) : id).build());
                    continue;
                }
                if (!url.startsWith("https://")) continue;
                MediaMetadata.Builder md = new MediaMetadata.Builder()
                        .setTitle(o.optString("title", ""))
                        .setArtist(o.optString("artist", ""));
                String img = o.optString("img", "");
                if (img.startsWith("https://")) md.setArtworkUri(Uri.parse(img));
                items.add(new MediaItem.Builder().setMediaId(id).setUri(url).setMediaMetadata(md.build()).build());
            }
        } catch (JSONException ignored) { }
        return items;
    }

    private static MediaItem item(MusicLibrary.Track t) {
        return new MediaItem.Builder()
                .setMediaId(String.valueOf(t.id))
                .setUri(MusicLibrary.uriOf(t.id))
                .setMediaMetadata(new MediaMetadata.Builder().setTitle(t.title).setArtist(t.artist).setAlbumTitle(t.album).build())
                .build();
    }

    void toggle() {
        ExoPlayer p = player;
        if (p == null || p.getMediaItemCount() == 0) return;
        if (p.isPlaying()) { p.pause(); return; }
        if (p.getPlaybackState() == Player.STATE_IDLE) p.prepare();
        else if (p.getPlaybackState() == Player.STATE_ENDED) p.seekToDefaultPosition();
        p.play();
    }

    void next() { skip(true); }
    void prev() { skip(false); }

    private void skip(boolean forward) {
        ExoPlayer p = player;
        if (p == null || p.getMediaItemCount() == 0) return;
        if (forward) p.seekToNextMediaItem(); else p.seekToPreviousMediaItem();
        if (p.getPlaybackState() == Player.STATE_IDLE) p.prepare();
        p.play();
    }

    void seek(double fraction) {
        ExoPlayer p = player;
        if (p == null) return;
        long d = p.getDuration();
        if (d != C.TIME_UNSET && d > 0) p.seekTo((long) (Math.max(0, Math.min(1, fraction)) * d));
    }

    /** Langsung ke lagu pada indeks antrean tanpa mengganti isi antrean. */
    void jump(int index) {
        ExoPlayer p = player;
        if (p == null || index < 0 || index >= p.getMediaItemCount()) return;
        errStreak = 0;
        p.seekTo(index, 0);
        if (p.getPlaybackState() == Player.STATE_IDLE) p.prepare();
        p.play();
    }

    /** repeat: 0 = mati, 1 = satu lagu, 2 = semua (nilai Player.REPEAT_MODE_*). */
    void mode(boolean shuffle, int repeat) {
        ExoPlayer p = player;
        if (p == null) return;
        if (p.getShuffleModeEnabled() != shuffle) p.setShuffleModeEnabled(shuffle);
        if (p.getRepeatMode() != repeat) p.setRepeatMode(repeat);
        pushOrder();
    }

    /** Kecepatan dan nada sekaligus (pitch 1 = normal, 1.122 = +2 semitone). */
    void params(double speed, double pitch) {
        ExoPlayer p = player;
        if (p != null) p.setPlaybackParameters(new PlaybackParameters(clampSpeed(speed), clampPitch(pitch)));
    }

    /* ---------- antrean: tambah / hapus / pindah ---------- */

    /** Tambah lagu ke antrean. where: "next" = putar setelah lagu sekarang, "end" = di akhir. */
    void add(String json, String where) {
        ensure(() -> {
            ArrayList<MediaItem> items = onlineItems(json);
            if (items.isEmpty()) {
                sink.emit(MainActivity.ev("nerr", "msg", "Lagu tidak punya alamat stream yang valid.", "final", true));
                return;
            }
            ExoPlayer p = player;
            int n = p.getMediaItemCount();
            if (n == 0) { // belum ada yang diputar: langsung putar
                start(items, 0, p.getShuffleModeEnabled(), p.getRepeatMode(), p.getPlaybackParameters().speed, p.getPlaybackParameters().pitch);
                return;
            }
            boolean next = "next".equals(where);
            int cur = p.getCurrentMediaItemIndex();
            PlayOrder.Mode order = PlaybackService.ORDER;
            order.kind = next ? PlayOrder.AT : PlayOrder.END;
            order.position = next && order.current != null ? order.current.positionOfIndex(cur) + 1 : 0;
            p.addMediaItems(next ? cur + 1 : n, items);
            sink.emit(MainActivity.ev("nqadd", "n", items.size(), "where", where));
            pushOrder();
        });
    }

    void remove(int index) {
        ExoPlayer p = player;
        if (p == null || index < 0 || index >= p.getMediaItemCount()) return;
        p.removeMediaItem(index);
        pushOrder();
    }

    /**
     * Pindahkan lagu pada indeks antrean ke posisi target di daftar "berikutnya"
     * (1 = tepat setelah lagu sekarang, -1 = paling akhir). Saat acak aktif posisi dihitung
     * dalam urutan acak, jadi urutan yang terlihat di layar benar-benar dipatuhi.
     */
    void move(int index, int target) {
        ExoPlayer p = player;
        if (p == null) return;
        int n = p.getMediaItemCount();
        int cur = p.getCurrentMediaItemIndex();
        if (index < 0 || index >= n || index == cur || target == 0) return;
        MediaItem it = p.getMediaItemAt(index);
        p.removeMediaItem(index);
        int curAfter = index < cur ? cur - 1 : cur;
        int remaining = p.getMediaItemCount();
        PlayOrder.Mode order = PlaybackService.ORDER;
        int insertAt;
        if (p.getShuffleModeEnabled()) {
            int posCur = order.current != null ? order.current.positionOfIndex(curAfter) : -1;
            int pos = posCur < 0 ? remaining : Math.min(remaining, posCur + Math.max(1, target));
            order.kind = target < 0 ? PlayOrder.END : PlayOrder.AT;
            order.position = pos;
            insertAt = Math.min(remaining, curAfter + 1);
        } else {
            insertAt = target < 0 ? remaining : Math.min(remaining, curAfter + Math.max(1, target));
        }
        p.addMediaItems(insertAt, Collections.singletonList(it));
        pushOrder();
    }

    /** Kirim urutan "lagu berikutnya" ke JS (indeks antrean setelah lagu sekarang). */
    void pushOrder() {
        ExoPlayer p = player;
        if (p == null) return;
        int n = p.getMediaItemCount();
        int cur = p.getCurrentMediaItemIndex();
        JSONArray o = new JSONArray();
        boolean shuffle = p.getShuffleModeEnabled();
        Timeline t = p.getCurrentTimeline();
        int i = cur, guard = 0;
        while (o.length() < ORDER_LIMIT && guard++ < n) {
            i = t.getNextWindowIndex(i, Player.REPEAT_MODE_OFF, shuffle);
            if (i == C.INDEX_UNSET) break;
            o.put(i);
        }
        sink.emit(MainActivity.ev("nq", "n", n, "cur", cur, "o", o));
    }

    /** JS mulai memutar sumber lain (web): jeda pemutar native. */
    void pause() {
        ExoPlayer p = PlaybackService.playerOrNull();
        if (p != null && p.isPlaying()) p.pause();
    }

    /** Aplikasi dibuka kembali saat musik masih berjalan: kirim antrean (id teks) dan status ke JS. */
    void sync() {
        ExoPlayer cur = PlaybackService.playerOrNull();
        if (cur == null || cur.getMediaItemCount() == 0) return;
        attach(cur);
        JSONArray sids = new JSONArray();
        for (int i = 0; i < cur.getMediaItemCount(); i++) sids.put(cur.getMediaItemAt(i).mediaId);
        MediaItem now = cur.getCurrentMediaItem();
        PlaybackParameters pp = cur.getPlaybackParameters();
        int[] fx = EqEngine.loadFx(ctx);
        sink.emit(MainActivity.ev("sync", "sids", sids, "sid", now == null ? "" : now.mediaId,
                "playing", cur.isPlaying(), "shuffle", cur.getShuffleModeEnabled(),
                "repeat", cur.getRepeatMode(), "speed", pp.speed, "pitch", pp.pitch,
                "bass", fx[0], "space", fx[1]));
        pos(cur);
        pushOrder();
    }

    /* ---------- event ke JS ---------- */

    private void state() {
        ExoPlayer p = player;
        if (p == null) return;
        sink.emit(MainActivity.ev("nstate", "playing", p.isPlaying(), "pw", p.getPlayWhenReady(), "st", p.getPlaybackState()));
    }

    private void pos(ExoPlayer p) {
        long d = p.getDuration();
        sink.emit(MainActivity.ev("npos", "p", p.getCurrentPosition(), "d", d == C.TIME_UNSET ? 0 : d));
    }

    private void tick() {
        h.removeCallbacks(ticker);
        h.removeCallbacks(vuTicker);
        if (visible && player != null && player.isPlaying()) {
            h.post(ticker);
            h.postDelayed(vuTicker, VU_INTERVAL);
        }
    }

    /** File rusak / format tidak didukung / lagu terhapus: lewati ke lagu berikutnya, jangan crash dan jangan berputar tanpa henti. */
    private void handleError() {
        ExoPlayer p = player;
        if (p == null) return;
        errStreak++;
        if (errStreak <= MAX_ERROR_STREAK && p.getMediaItemCount() > 1) {
            sink.emit(MainActivity.ev("nerr", "msg", "Lagu tidak bisa diputar, dilewati.", "final", false));
            p.seekToNextMediaItem();
            p.prepare();
            p.play();
        } else {
            errStreak = 0;
            sink.emit(MainActivity.ev("nerr", "msg", "Lagu tidak bisa diputar. Cek koneksi internet lalu coba lagi.", "final", true));
            p.pause();
        }
    }
}
