package com.sunnydash.game.audio;

import android.content.Context;
import android.content.SharedPreferences;
import android.media.AudioAttributes;
import android.media.AudioFormat;
import android.media.AudioTrack;
import android.media.SoundPool;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.util.Random;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public final class SoundManager {

    private static final String PREFS_AUDIO = "sunny_dash_audio_v1";
    private static final String KEY_MUTED = "sfx_muted";
    private static final String KEY_MUSIC = "music_enabled";

    private static final int SAMPLE_RATE = 22050;
    private static final double STEP_DURATION_SEC = 60.0 / 132.0 / 2.0; // 132 BPM eighth notes

    private static final int[] MELODY_STEPS = {
            72, 0, 76, 79, 84, 0, 79, 76,
            74, 0, 79, 74, 71, 0, 74, 0,
            72, 0, 76, 81, 79, 0, 76, 72,
            69, 0, 72, 77, 76, 74, 72, 74,
            76, 0, 79, 84, 83, 0, 79, 76,
            77, 0, 81, 84, 81, 0, 77, 72,
            74, 76, 77, 79, 81, 0, 79, 74,
            76, 74, 72, 0, 79, 0, 72, 0
    };

    private static final int[] BASS_STEPS = {
            48, 0, 55, 0, 48, 0, 55, 0,
            43, 0, 50, 0, 43, 0, 50, 0,
            45, 0, 52, 0, 45, 0, 52, 0,
            41, 0, 48, 0, 43, 0, 50, 0,
            48, 0, 55, 0, 48, 0, 55, 0,
            41, 0, 48, 0, 41, 0, 48, 0,
            50, 0, 57, 0, 43, 0, 50, 0,
            48, 0, 55, 0, 43, 0, 48, 0
    };

    private static final int[] ARP_STEPS = {
            60, 64, 67, 64, 60, 64, 67, 64,
            59, 62, 67, 62, 59, 62, 67, 62,
            60, 64, 69, 64, 60, 64, 69, 64,
            57, 60, 65, 60, 59, 62, 67, 62,
            60, 64, 67, 64, 60, 64, 67, 64,
            57, 60, 65, 60, 57, 60, 65, 60,
            57, 62, 65, 62, 59, 62, 67, 62,
            60, 64, 67, 64, 60, 64, 67, 64
    };

    private final Context appContext;
    private final SharedPreferences prefs;
    private final ExecutorService executor = Executors.newSingleThreadExecutor();

    private volatile boolean muted;
    private volatile boolean musicEnabled;
    private volatile boolean hasInteracted;
    private volatile boolean musicPaused;
    private volatile boolean musicDucked;
    private volatile boolean disposed;
    private volatile boolean initialized;

    private AudioTrack musicTrack;
    private SoundPool soundPool;

    private int sfxJump;
    private int sfxDoubleJump;
    private int sfxLand;
    private int sfxCoin;
    private int sfxMilestone;
    private int sfxStart;
    private int sfxGameOver;
    private int sfxTick;
    private int sfxPowerUp;
    private int sfxShieldBreak;
    private int sfxPurchase;
    private int sfxAchievement;

    public SoundManager(Context context) {
        this.appContext = context.getApplicationContext();
        this.prefs = appContext.getSharedPreferences(PREFS_AUDIO, Context.MODE_PRIVATE);
        this.muted = prefs.getBoolean(KEY_MUTED, false);
        this.musicEnabled = prefs.getBoolean(KEY_MUSIC, true);

        executor.execute(this::buildAudioAsync);
    }

    private void buildAudioAsync() {
        if (disposed) return;

        AudioAttributes attrs = new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_GAME)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build();

        SoundPool pool = new SoundPool.Builder()
                .setMaxStreams(8)
                .setAudioAttributes(attrs)
                .build();

        try {
            File cacheDir = appContext.getCacheDir();
            sfxJump = loadSynthSfx(pool, cacheDir, "sd_jump.wav", synthJump());
            sfxDoubleJump = loadSynthSfx(pool, cacheDir, "sd_double_jump.wav", synthDoubleJump());
            sfxLand = loadSynthSfx(pool, cacheDir, "sd_land.wav", synthLand());
            sfxCoin = loadSynthSfx(pool, cacheDir, "sd_coin.wav", synthCoin());
            sfxMilestone = loadSynthSfx(pool, cacheDir, "sd_milestone.wav", synthChord(new double[]{523.25, 659.25, 783.99, 1046.5}, 0.055, 0.28, 0.30, true));
            sfxStart = loadSynthSfx(pool, cacheDir, "sd_start.wav", synthChord(new double[]{440.0, 554.37, 659.25}, 0.05, 0.16, 0.30, false));
            sfxGameOver = loadSynthSfx(pool, cacheDir, "sd_gameover.wav", synthGameOver());
            sfxTick = loadSynthSfx(pool, cacheDir, "sd_tick.wav", synthSweep(640.0, 640.0, 0.055, 0.22, false));
            sfxPowerUp = loadSynthSfx(pool, cacheDir, "sd_powerup.wav", synthChord(new double[]{523.25, 659.25, 783.99, 1046.5, 1318.5}, 0.042, 0.16, 0.32, true));
            sfxShieldBreak = loadSynthSfx(pool, cacheDir, "sd_shield.wav", synthShieldBreak());
            sfxPurchase = loadSynthSfx(pool, cacheDir, "sd_purchase.wav", synthChord(new double[]{587.33, 880.0, 1174.66}, 0.055, 0.19, 0.30, false));
            sfxAchievement = loadSynthSfx(pool, cacheDir, "sd_achievement.wav", synthChord(new double[]{523.25, 659.25, 783.99, 1046.5, 1318.5}, 0.07, 0.34, 0.30, true));
        } catch (Exception ignored) {
            // Audio SFX are optional if storage fails
        }

        short[] musicPcm = synthMusicLoop();
        AudioTrack track = null;
        try {
            AudioAttributes musicAttrs = new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_GAME)
                    .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                    .build();
            AudioFormat format = new AudioFormat.Builder()
                    .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                    .setSampleRate(SAMPLE_RATE)
                    .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                    .build();

            int bytes = musicPcm.length * 2;
            track = new AudioTrack.Builder()
                    .setAudioAttributes(musicAttrs)
                    .setAudioFormat(format)
                    .setBufferSizeInBytes(bytes)
                    .setTransferMode(AudioTrack.MODE_STATIC)
                    .build();

            track.write(musicPcm, 0, musicPcm.length);
            track.setLoopPoints(0, musicPcm.length, -1);
        } catch (Exception ignored) {
            if (track != null) {
                try {
                    track.release();
                } catch (Exception ignore2) {}
            }
            track = null;
        }

        synchronized (this) {
            if (disposed) {
                pool.release();
                if (track != null) track.release();
                return;
            }
            this.soundPool = pool;
            this.musicTrack = track;
            this.initialized = true;
            syncMusicPlaybackLocked();
        }
    }

    public synchronized void unlock() {
        hasInteracted = true;
        syncMusicPlaybackLocked();
    }

    public boolean isMuted() {
        return muted;
    }

    public boolean isMusicEnabled() {
        return musicEnabled;
    }

    public boolean toggleMute() {
        hasInteracted = true;
        muted = !muted;
        prefs.edit().putBoolean(KEY_MUTED, muted).apply();
        if (!muted) {
            unlock();
            playTick();
        }
        return muted;
    }

    public boolean toggleMusic() {
        hasInteracted = true;
        musicEnabled = !musicEnabled;
        prefs.edit().putBoolean(KEY_MUSIC, musicEnabled).apply();
        synchronized (this) {
            syncMusicPlaybackLocked();
        }
        return musicEnabled;
    }

    public synchronized void setMusicState(boolean paused, boolean ducked) {
        this.musicPaused = paused;
        this.musicDucked = ducked;
        syncMusicPlaybackLocked();
    }

    public synchronized void onAppPause() {
        if (musicTrack != null && musicTrack.getState() == AudioTrack.STATE_INITIALIZED) {
            try {
                if (musicTrack.getPlayState() == AudioTrack.PLAYSTATE_PLAYING) {
                    musicTrack.pause();
                }
            } catch (Exception ignored) {}
        }
    }

    public synchronized void onAppResume() {
        syncMusicPlaybackLocked();
    }

    private void syncMusicPlaybackLocked() {
        if (!initialized || disposed || musicTrack == null) return;
        if (musicTrack.getState() != AudioTrack.STATE_INITIALIZED) return;

        try {
            if (hasInteracted && musicEnabled && !musicPaused) {
                float vol = musicDucked ? 0.36f : 0.85f;
                musicTrack.setVolume(vol);
                if (musicTrack.getPlayState() != AudioTrack.PLAYSTATE_PLAYING) {
                    musicTrack.play();
                }
            } else {
                if (musicTrack.getPlayState() == AudioTrack.PLAYSTATE_PLAYING) {
                    musicTrack.pause();
                }
            }
        } catch (Exception ignored) {}
    }

    public void dispose() {
        synchronized (this) {
            disposed = true;
            if (musicTrack != null) {
                try {
                    musicTrack.stop();
                } catch (Exception ignored) {}
                try {
                    musicTrack.release();
                } catch (Exception ignored) {}
                musicTrack = null;
            }
            if (soundPool != null) {
                try {
                    soundPool.release();
                } catch (Exception ignored) {}
                soundPool = null;
            }
        }
        executor.shutdownNow();
    }

    public void playJump() {
        playClip(sfxJump, 0.72f, 1.0f);
    }

    public void playDoubleJump() {
        playClip(sfxDoubleJump, 0.75f, 1.0f);
    }

    public void playLand() {
        playClip(sfxLand, 0.55f, 1.0f);
    }

    public void playCoin(int comboCount) {
        float semitones = Math.min(comboCount, 8) * 0.5f;
        float rate = (float) Math.pow(2.0, semitones / 12.0);
        playClip(sfxCoin, 0.78f, Math.min(2.0f, rate));
    }

    public void playMilestone() {
        playClip(sfxMilestone, 0.78f, 1.0f);
    }

    public void playStart() {
        playClip(sfxStart, 0.75f, 1.0f);
    }

    public void playGameOver() {
        playClip(sfxGameOver, 0.78f, 1.0f);
    }

    public void playTick() {
        playClip(sfxTick, 0.55f, 1.0f);
    }

    public void playPowerUp() {
        playClip(sfxPowerUp, 0.82f, 1.0f);
    }

    public void playShieldBreak() {
        playClip(sfxShieldBreak, 0.82f, 1.0f);
    }

    public void playPurchase() {
        playClip(sfxPurchase, 0.80f, 1.0f);
    }

    public void playAchievement() {
        playClip(sfxAchievement, 0.82f, 1.0f);
    }

    private void playClip(int soundId, float vol, float rate) {
        if (muted || disposed || soundPool == null || soundId == 0) return;
        try {
            soundPool.play(soundId, vol, vol, 1, 0, rate);
        } catch (Exception ignored) {}
    }

    private static double midiToFreq(int midi) {
        return 440.0 * Math.pow(2.0, (midi - 69) / 12.0);
    }

    private static double triangleWave(double phase) {
        double p = phase - Math.floor(phase);
        return 4.0 * Math.abs(p - 0.5) - 1.0;
    }

    private short[] synthMusicLoop() {
        int stepSamples = (int) Math.round(STEP_DURATION_SEC * SAMPLE_RATE);
        int totalSamples = stepSamples * MELODY_STEPS.length;
        double[] mix = new double[totalSamples];
        Random rng = new Random(1337L);

        int leadDur = (int) (stepSamples * 1.45);
        int bassDur = (int) (stepSamples * 1.60);
        int arpDur = (int) (stepSamples * 0.88);
        int hatDur = (int) (0.042 * SAMPLE_RATE);

        for (int step = 0; step < MELODY_STEPS.length; step++) {
            int offset = step * stepSamples;

            int melodyNote = MELODY_STEPS[step];
            if (melodyNote > 0) {
                double freq = midiToFreq(melodyNote);
                double prev = 0;
                for (int i = 0; i < leadDur; i++) {
                    double t = (double) i / SAMPLE_RATE;
                    double env = Math.min(1.0, t / 0.015) * Math.exp(-3.5 * t / (STEP_DURATION_SEC * 1.45));
                    double raw = triangleWave(t * freq);
                    prev = prev + 0.38 * (raw - prev); // Warm low-pass smoothing
                    mix[(offset + i) % totalSamples] += prev * env * 0.16;
                }
            }

            int bassNote = BASS_STEPS[step];
            if (bassNote > 0) {
                double freq = midiToFreq(bassNote);
                for (int i = 0; i < bassDur; i++) {
                    double t = (double) i / SAMPLE_RATE;
                    double env = Math.min(1.0, t / 0.014) * Math.exp(-3.4 * t / (STEP_DURATION_SEC * 1.6));
                    mix[(offset + i) % totalSamples] += Math.sin(2.0 * Math.PI * freq * t) * env * 0.22;
                }
            }

            int arpNote = ARP_STEPS[step];
            if (arpNote > 0) {
                double freq = midiToFreq(arpNote);
                for (int i = 0; i < arpDur; i++) {
                    double t = (double) i / SAMPLE_RATE;
                    double env = Math.min(1.0, t / 0.010) * Math.exp(-3.6 * t / (STEP_DURATION_SEC * 0.88));
                    mix[(offset + i) % totalSamples] += Math.sin(2.0 * Math.PI * freq * t) * env * 0.06;
                }
            }

            if (step % 2 == 1) {
                double lastNoise = 0;
                for (int i = 0; i < hatDur; i++) {
                    double t = (double) i / SAMPLE_RATE;
                    double env = Math.min(1.0, t / 0.004) * Math.exp(-4.2 * t / 0.042);
                    double white = rng.nextDouble() * 2.0 - 1.0;
                    double hp = white - lastNoise; // Simple high-pass brush
                    lastNoise = white;
                    mix[(offset + i) % totalSamples] += hp * env * 0.025;
                }
            }
        }

        short[] pcm = new short[totalSamples];
        for (int i = 0; i < totalSamples; i++) {
            double clamped = Math.max(-0.95, Math.min(0.95, mix[i]));
            pcm[i] = (short) (clamped * 32767.0);
        }
        return pcm;
    }

    private short[] synthJump() {
        return synthSweep(290.0, 590.0, 0.15, 0.34, false);
    }

    private short[] synthDoubleJump() {
        double[] freqs = {480.0, 720.0, 960.0};
        double totalDur = 0.20;
        int n = (int) (totalDur * SAMPLE_RATE);
        double[] buf = new double[n];
        for (int idx = 0; idx < freqs.length; idx++) {
            int start = (int) (idx * 0.032 * SAMPLE_RATE);
            int dur = (int) (0.11 * SAMPLE_RATE);
            double f0 = freqs[idx];
            double f1 = f0 * 1.18;
            double phase = 0;
            for (int i = 0; i < dur && start + i < n; i++) {
                double u = (double) i / dur;
                double f = f0 * Math.pow(f1 / f0, u);
                phase += f / SAMPLE_RATE;
                double t = (double) i / SAMPLE_RATE;
                double env = Math.min(1.0, t / 0.01) * Math.exp(-3.6 * u);
                buf[start + i] += triangleWave(phase) * env * 0.26;
            }
        }
        return toShortPcm(buf);
    }

    private short[] synthLand() {
        return synthSweep(140.0, 65.0, 0.08, 0.26, false);
    }

    private short[] synthCoin() {
        double dur = 0.22;
        int n = (int) (dur * SAMPLE_RATE);
        double[] buf = new double[n];
        int split = (int) (0.055 * SAMPLE_RATE);
        double p1 = 0;
        double p2 = 0;
        for (int i = 0; i < n; i++) {
            double f1 = i < split ? 880.0 : 880.0 * 1.334;
            double f2 = f1 * 2.0;
            p1 += f1 / SAMPLE_RATE;
            p2 += f2 / SAMPLE_RATE;
            double u = (double) i / n;
            double t = (double) i / SAMPLE_RATE;
            double env = Math.min(1.0, t / 0.012) * Math.exp(-3.8 * u);
            buf[i] = (Math.sin(2.0 * Math.PI * p1) * 0.65 + triangleWave(p2) * 0.35) * env * 0.30;
        }
        return toShortPcm(buf);
    }

    private short[] synthGameOver() {
        double[] notes = {330.0, 277.18, 220.0};
        int n = (int) (0.42 * SAMPLE_RATE);
        double[] buf = new double[n];
        for (int idx = 0; idx < notes.length; idx++) {
            int start = (int) (idx * 0.09 * SAMPLE_RATE);
            int dur = (int) (0.18 * SAMPLE_RATE);
            double f0 = notes[idx];
            double f1 = f0 * 0.85;
            double phase = 0;
            double lp = 0;
            for (int i = 0; i < dur && start + i < n; i++) {
                double u = (double) i / dur;
                double f = f0 * Math.pow(f1 / f0, u);
                phase += f / SAMPLE_RATE;
                double saw = 2.0 * (phase - Math.floor(phase)) - 1.0;
                lp += 0.25 * (saw - lp);
                double t = (double) i / SAMPLE_RATE;
                double env = Math.min(1.0, t / 0.015) * Math.exp(-3.4 * u);
                buf[start + i] += lp * env * 0.28;
            }
        }
        return toShortPcm(buf);
    }

    private short[] synthShieldBreak() {
        double[] notes = {880.0, 660.0, 520.0};
        int n = (int) (0.24 * SAMPLE_RATE);
        double[] buf = new double[n];
        for (int idx = 0; idx < notes.length; idx++) {
            int start = (int) (idx * 0.04 * SAMPLE_RATE);
            int dur = (int) (0.13 * SAMPLE_RATE);
            double f0 = notes[idx];
            double f1 = f0 * 0.72;
            double phase = 0;
            for (int i = 0; i < dur && start + i < n; i++) {
                double u = (double) i / dur;
                double f = f0 * Math.pow(f1 / f0, u);
                phase += f / SAMPLE_RATE;
                double t = (double) i / SAMPLE_RATE;
                double env = Math.min(1.0, t / 0.01) * Math.exp(-3.5 * u);
                buf[start + i] += Math.sin(2.0 * Math.PI * phase) * env * 0.28;
            }
        }
        return toShortPcm(buf);
    }

    private short[] synthChord(double[] freqs, double stepSec, double noteDurSec, double amp, boolean triangle) {
        double total = freqs.length * stepSec + noteDurSec + 0.02;
        int n = (int) (total * SAMPLE_RATE);
        double[] buf = new double[n];
        for (int idx = 0; idx < freqs.length; idx++) {
            int start = (int) (idx * stepSec * SAMPLE_RATE);
            int dur = (int) (noteDurSec * SAMPLE_RATE);
            double freq = freqs[idx];
            for (int i = 0; i < dur && start + i < n; i++) {
                double t = (double) i / SAMPLE_RATE;
                double u = (double) i / dur;
                double env = Math.min(1.0, t / 0.018) * Math.exp(-3.6 * u);
                double sample = triangle ? triangleWave(t * freq) : Math.sin(2.0 * Math.PI * freq * t);
                buf[start + i] += sample * env * amp;
            }
        }
        return toShortPcm(buf);
    }

    private short[] synthSweep(double f0, double f1, double durSec, double amp, boolean triangle) {
        int n = (int) (durSec * SAMPLE_RATE);
        double[] buf = new double[n];
        double phase = 0;
        for (int i = 0; i < n; i++) {
            double u = (double) i / n;
            double f = f0 * Math.pow(f1 / f0, u);
            phase += f / SAMPLE_RATE;
            double t = (double) i / SAMPLE_RATE;
            double env = Math.min(1.0, t / 0.012) * Math.exp(-3.4 * u);
            double wave = triangle ? triangleWave(phase) : Math.sin(2.0 * Math.PI * phase);
            buf[i] = wave * env * amp;
        }
        return toShortPcm(buf);
    }

    private static short[] toShortPcm(double[] buf) {
        short[] pcm = new short[buf.length];
        for (int i = 0; i < buf.length; i++) {
            double clamped = Math.max(-0.95, Math.min(0.95, buf[i]));
            pcm[i] = (short) (clamped * 32767.0);
        }
        return pcm;
    }

    private int loadSynthSfx(SoundPool pool, File cacheDir, String filename, short[] pcm) throws IOException {
        File file = new File(cacheDir, filename);
        writeWavFile(file, pcm, SAMPLE_RATE);
        return pool.load(file.getAbsolutePath(), 1);
    }

    private static void writeWavFile(File file, short[] pcm, int sampleRate) throws IOException {
        int dataLen = pcm.length * 2;
        byte[] header = new byte[44];
        int totalDataLen = dataLen + 36;
        int byteRate = sampleRate * 2;

        header[0] = 'R'; header[1] = 'I'; header[2] = 'F'; header[3] = 'F';
        header[4] = (byte) (totalDataLen & 0xff);
        header[5] = (byte) ((totalDataLen >> 8) & 0xff);
        header[6] = (byte) ((totalDataLen >> 16) & 0xff);
        header[7] = (byte) ((totalDataLen >> 24) & 0xff);
        header[8] = 'W'; header[9] = 'A'; header[10] = 'V'; header[11] = 'E';
        header[12] = 'f'; header[13] = 'm'; header[14] = 't'; header[15] = ' ';
        header[16] = 16; header[17] = 0; header[18] = 0; header[19] = 0;
        header[20] = 1; header[21] = 0; // PCM
        header[22] = 1; header[23] = 0; // Mono
        header[24] = (byte) (sampleRate & 0xff);
        header[25] = (byte) ((sampleRate >> 8) & 0xff);
        header[26] = (byte) ((sampleRate >> 16) & 0xff);
        header[27] = (byte) ((sampleRate >> 24) & 0xff);
        header[28] = (byte) (byteRate & 0xff);
        header[29] = (byte) ((byteRate >> 8) & 0xff);
        header[30] = (byte) ((byteRate >> 16) & 0xff);
        header[31] = (byte) ((byteRate >> 24) & 0xff);
        header[32] = 2; header[33] = 0;
        header[34] = 16; header[35] = 0;
        header[36] = 'd'; header[37] = 'a'; header[38] = 't'; header[39] = 'a';
        header[40] = (byte) (dataLen & 0xff);
        header[41] = (byte) ((dataLen >> 8) & 0xff);
        header[42] = (byte) ((dataLen >> 16) & 0xff);
        header[43] = (byte) ((dataLen >> 24) & 0xff);

        byte[] pcmBytes = new byte[dataLen];
        for (int i = 0; i < pcm.length; i++) {
            pcmBytes[i * 2] = (byte) (pcm[i] & 0xff);
            pcmBytes[i * 2 + 1] = (byte) ((pcm[i] >> 8) & 0xff);
        }

        try (FileOutputStream fos = new FileOutputStream(file)) {
            fos.write(header);
            fos.write(pcmBytes);
        }
    }
}
