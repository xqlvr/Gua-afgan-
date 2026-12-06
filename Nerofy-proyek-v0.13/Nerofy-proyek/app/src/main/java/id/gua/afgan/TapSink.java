package id.gua.afgan;

import androidx.annotation.Nullable;
import androidx.annotation.OptIn;
import androidx.media3.common.Format;
import androidx.media3.common.MimeTypes;
import androidx.media3.common.util.UnstableApi;
import androidx.media3.exoplayer.audio.AudioSink;
import androidx.media3.exoplayer.audio.ForwardingAudioSink;
import java.nio.ByteBuffer;

/**
 * Pembungkus AudioSink yang membaca PCM yang sudah didekode (tanpa mengubah atau menahannya) untuk
 * visualizer. Dipasang di depan pemroses internal ExoPlayer sehingga berlaku untuk semua format,
 * termasuk keluaran float/hi-res yang tidak melewati AudioProcessor milik aplikasi.
 * Semua metode dipanggil dari thread pemutaran.
 */
@OptIn(markerClass = UnstableApi.class)
final class TapSink extends ForwardingAudioSink {
    private final FftTap tap;
    private int frameBytes, encoding, sampleRate;

    TapSink(AudioSink sink, FftTap tap) {
        super(sink);
        this.tap = tap;
    }

    @Override
    public void configure(Format inputFormat, int specifiedBufferSize, @Nullable int[] outputChannels)
            throws ConfigurationException {
        // Hanya PCM yang dianalisis; pada passthrough (MP3/AAC langsung ke speaker) tidak ada PCM.
        int enc = inputFormat.pcmEncoding;
        int frame = FftTap.bytesPerSample(enc) * inputFormat.channelCount;
        boolean pcm = MimeTypes.AUDIO_RAW.equals(inputFormat.sampleMimeType) && frame > 0;
        frameBytes = pcm ? frame : 0;
        encoding = pcm ? enc : 0;
        sampleRate = pcm ? inputFormat.sampleRate : 0;
        tap.reset();
        super.configure(inputFormat, specifiedBufferSize, outputChannels);
    }

    @Override
    public boolean handleBuffer(ByteBuffer buffer, long presentationTimeUs, int encodedAccessUnitCount)
            throws InitializationException, WriteException {
        if (frameBytes == 0) return super.handleBuffer(buffer, presentationTimeUs, encodedAccessUnitCount);
        int start = buffer.position();
        boolean handled = super.handleBuffer(buffer, presentationTimeUs, encodedAccessUnitCount);
        int consumed = buffer.position() - start;
        if (consumed > 0) {
            // Hanya bagian yang benar-benar dipakai sink pada panggilan ini, agar tidak dobel
            // saat satu buffer diproses lebih dari satu kali.
            ByteBuffer slice = buffer.duplicate();
            slice.position(start);
            slice.limit(start + consumed);
            tap.feed(slice, frameBytes, encoding, sampleRate);
        }
        return handled;
    }

    @Override public void flush() {
        tap.reset();
        super.flush();
    }
}
