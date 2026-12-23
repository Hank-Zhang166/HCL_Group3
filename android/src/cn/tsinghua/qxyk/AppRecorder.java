package cn.tsinghua.qxyk;

import android.app.Activity;
import android.graphics.Bitmap;
import android.graphics.Insets;
import android.graphics.Rect;
import android.media.MediaRecorder;
import android.os.Build;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.Looper;
import android.util.Log;
import android.view.PixelCopy;
import android.view.Surface;
import android.view.View;
import android.view.WindowInsets;

import java.io.File;
import java.io.IOException;
import java.util.concurrent.FutureTask;
import java.util.concurrent.TimeUnit;
import java.util.function.Consumer;

/** Captures only the host window's visible content. Control calls run on the UI thread. */
public final class AppRecorder {
    private static final String TAG = "AppRecorder";
    private static final int FPS = 15;
    private final Activity activity;
    private final View appView;
    private final File output;
    private final Consumer<String> onError;
    private final boolean withMic;
    private final Handler ui = new Handler(Looper.getMainLooper());

    private volatile MediaRecorder recorder;
    public int microphoneLevel() {
        MediaRecorder current = recorder;
        if (current == null || !withMic) return 0;
        try { return current.getMaxAmplitude(); }
        catch (RuntimeException unavailable) { return 0; }
    }
    private Surface input;
    private HandlerThread thread;
    private Handler worker;
    private RecorderRenderer renderer;
    private Bitmap buffer;
    private boolean recording;
    private boolean failed;
    private boolean suspended;
    private boolean copying;
    private int failures;
    private int written;
    private volatile int generation;

    public AppRecorder(Activity activity, View appView, File output, Consumer<String> onError) {
        this(activity, appView, output, onError, true);
    }

    public AppRecorder(Activity activity, View appView, File output, Consumer<String> onError,
                       boolean withMic) {
        this.activity = activity;
        this.appView = appView;
        this.output = output;
        this.onError = onError;
        this.withMic = withMic;
    }

    public void start() throws Exception {
        if (recorder != null) throw new IllegalStateException("正在录制");
        Rect area = visibleArea();
        if (area.isEmpty()) throw new IOException("应用画面暂时不可见，请返回后重试");
        failed = suspended = copying = false;
        failures = written = 0;
        // Older codecs occasionally reject tall portrait profiles. Retry at a lower resolution.
        try {
            prepare(area, 720, 1536, 2_500_000);
        } catch (SecurityException denied) {
            release();
            throw denied;
        } catch (Exception first) {
            release();
            Log.w(TAG, "Trying smaller video profile", first);
            try {
                prepare(area, 480, 960, 1_200_000);
            } catch (Exception second) {
                release();
                second.addSuppressed(first);
                throw second;
            }
        }
        recording = true;
        ui.post(tick);
    }

    @SuppressWarnings("deprecation")
    private void prepare(Rect area, int maxWidth, int maxHeight, int bitrate) throws Exception {
        double scale = Math.min((double) maxWidth / area.width(), (double) maxHeight / area.height());
        int width = Math.max(16, (int) (area.width() * scale / 16 + .5) * 16);
        int height = Math.max(16, (int) (area.height() * scale / 16 + .5) * 16);
        recorder = Build.VERSION.SDK_INT >= 31 ? new MediaRecorder(activity) : new MediaRecorder();
        recorder.setOnErrorListener((source, what, extra) -> {
            if (recorder == source) fail("录制中断，请检查麦克风或剩余存储空间");
        });
        if (withMic) recorder.setAudioSource(MediaRecorder.AudioSource.MIC);
        recorder.setVideoSource(MediaRecorder.VideoSource.SURFACE);
        recorder.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4);
        recorder.setVideoSize(width, height);
        recorder.setVideoEncodingBitRate(bitrate);
        recorder.setVideoFrameRate(FPS);
        recorder.setVideoEncoder(MediaRecorder.VideoEncoder.H264);
        if (withMic) {
            recorder.setAudioChannels(1);
            recorder.setAudioSamplingRate(44_100);
            recorder.setAudioEncodingBitRate(96_000);
            recorder.setAudioEncoder(MediaRecorder.AudioEncoder.AAC);
        }
        recorder.setOutputFile(output);
        recorder.prepare();
        input = recorder.getSurface();
        buffer = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888);
        thread = new HandlerThread("QxykVideo");
        thread.start();
        worker = new Handler(thread.getLooper());
        RecorderRenderer target = renderer = new RecorderRenderer();
        Surface sink = input;
        FutureTask<Void> init = new FutureTask<>(() -> {
            target.attach(sink, width, height);
            return null;
        });
        worker.post(init);
        init.get(3, TimeUnit.SECONDS);
        recorder.start();
    }

    @SuppressWarnings("deprecation")
    private Rect visibleArea() {
        Rect area = new Rect();
        // PixelCopy(Window, ...) expects root-view coordinates. A WebView's local
        // visible rectangle includes its scroll position, which must not move the crop.
        if (!appView.isShown() || !appView.getGlobalVisibleRect(area)) return new Rect();
        View decor = activity.getWindow().getDecorView();
        WindowInsets insets = decor.getRootWindowInsets();
        if (insets != null) {
            Insets edges = Build.VERSION.SDK_INT >= 30
                    ? insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.ime()
                                       | WindowInsets.Type.displayCutout())
                    : insets.getSystemWindowInsets();
            if (!area.intersect(edges.left, edges.top, decor.getWidth() - edges.right,
                                decor.getHeight() - edges.bottom)) return new Rect();
        }
        return area;
    }

    // One outstanding readback, even if the encoder or a busy WebView misses frame deadlines.
    private final Runnable tick = new Runnable() {
        @Override public void run() {
            if (!recording || suspended || failed) return;
            ui.postDelayed(this, 1000 / FPS);
            if (copying) return;
            Rect area = visibleArea();
            if (area.isEmpty()) {
                completed(false);
                return;
            }
            copying = true;
            int token = generation;
            Bitmap image = buffer;
            RecorderRenderer sink = renderer;
            try {
                PixelCopy.request(activity.getWindow(), new Rect(area), image, result -> {
                    boolean ok = false;
                    if (token == generation && result == PixelCopy.SUCCESS) {
                        try {
                            sink.draw(image, area.width(), area.height());
                            ok = true;
                        } catch (RuntimeException problem) {
                            Log.w(TAG, "Frame submission failed", problem);
                        }
                    }
                    boolean sent = ok;
                    ui.post(() -> {
                        if (sink != renderer) return;
                        copying = false;
                        if (token == generation) completed(sent);
                    });
                }, worker);
            } catch (IllegalArgumentException | IllegalStateException unavailable) {
                copying = false;
                completed(false);
            }
        }
    };

    private void completed(boolean success) {
        if (success) {
            written++;
            failures = 0;
        } else if (++failures >= 2 * FPS) {
            fail("无法持续录制应用画面，请回到应用后重试");
        }
    }

    private void fail(String message) {
        if (!recording || failed) return;
        failed = true;
        stop();
        onError.accept(message);
    }

    /** Only for loss of foreground, never for a participant's question/pause. */
    public void suspend() {
        if (!recording || suspended) return;
        suspended = true;
        generation++;
        ui.removeCallbacks(tick);
        try {
            recorder.pause();
        } catch (RuntimeException error) {
            fail("无法暂停录制，已停止采集");
        }
    }

    public void resume() {
        if (!recording || !suspended) return;
        try {
            recorder.resume();
            suspended = false;
            failures = 0;
            ui.post(tick);
        } catch (RuntimeException error) {
            fail("恢复录制失败，请重新开始测试");
        }
    }

    public boolean stop() {
        if (!recording) return false;
        recording = false;
        generation++;
        ui.removeCallbacks(tick);
        try {
            recorder.stop();
            return !failed && written > 0 && output.length() > 0;
        } catch (RuntimeException error) {
            Log.e(TAG, "Unable to finalize MP4", error);
            return false;
        } finally {
            release();
        }
    }

    private void release() {
        if (thread != null) {
            RecorderRenderer sink = renderer;
            Surface surface = input;
            worker.post(() -> {
                sink.release();
                surface.release();
            });
            thread.quitSafely();
        } else if (input != null) {
            input.release();
        }
        if (recorder != null) recorder.release();
        renderer = null;
        thread = null;
        worker = null;
        input = null;
        recorder = null;
        buffer = null;
    }
}
