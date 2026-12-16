package com.sunnydash.game.engine;

import android.content.Context;
import android.graphics.Canvas;
import android.util.AttributeSet;
import android.view.MotionEvent;
import android.view.SurfaceHolder;
import android.view.SurfaceView;

import com.sunnydash.game.model.GameModels.GameStatus;

public final class GameSurfaceView extends SurfaceView implements SurfaceHolder.Callback, Runnable {

    private static final long TARGET_FRAME_NANOS = 16_666_667L; // ~60 FPS

    private RunnerEngine engine;
    private Thread gameThread;
    private volatile boolean running = false;
    private volatile boolean surfaceReady = false;
    private float touchStartY = 0f;
    private boolean fastFallTriggered = false;

    public GameSurfaceView(Context context) {
        super(context);
        init();
    }

    public GameSurfaceView(Context context, AttributeSet attrs) {
        super(context, attrs);
        init();
    }

    public GameSurfaceView(Context context, AttributeSet attrs, int defStyleAttr) {
        super(context, attrs, defStyleAttr);
        init();
    }

    private void init() {
        getHolder().addCallback(this);
        setFocusable(true);
    }

    public void setEngine(RunnerEngine engine) {
        this.engine = engine;
        if (getWidth() > 0 && getHeight() > 0 && engine != null) {
            engine.resize(getWidth(), getHeight());
        }
    }

    public void resumeLoop() {
        if (surfaceReady && !running) {
            startThread();
        }
    }

    public void pauseLoop() {
        stopThread();
    }

    @Override
    public void surfaceCreated(SurfaceHolder holder) {
        surfaceReady = true;
        if (engine != null && getWidth() > 0 && getHeight() > 0) {
            engine.resize(getWidth(), getHeight());
        }
        startThread();
    }

    @Override
    public void surfaceChanged(SurfaceHolder holder, int format, int width, int height) {
        if (engine != null) {
            engine.resize(width, height);
        }
    }

    @Override
    public void surfaceDestroyed(SurfaceHolder holder) {
        surfaceReady = false;
        stopThread();
    }

    private synchronized void startThread() {
        if (running) return;
        running = true;
        gameThread = new Thread(this, "SunnyDashRenderThread");
        gameThread.start();
    }

    private synchronized void stopThread() {
        if (!running) return;
        running = false;
        if (gameThread != null) {
            try {
                gameThread.join(600L);
            } catch (InterruptedException ignored) {
                Thread.currentThread().interrupt();
            }
            gameThread = null;
        }
    }

    @Override
    public void run() {
        long lastNanos = System.nanoTime();
        while (running) {
            long frameStart = System.nanoTime();
            float rawDt = (frameStart - lastNanos) / 1_000_000_000f;
            lastNanos = frameStart;
            float dt = Math.min(0.05f, Math.max(0.001f, rawDt));

            if (engine != null) {
                engine.step(dt);
                Canvas canvas = null;
                try {
                    canvas = getHolder().lockCanvas();
                    if (canvas != null) {
                        engine.render(canvas);
                    }
                } catch (Exception ignored) {
                    // Ignore transient surface lock errors
                } finally {
                    if (canvas != null) {
                        try {
                            getHolder().unlockCanvasAndPost(canvas);
                        } catch (Exception ignored) {}
                    }
                }
            }

            // Battery-friendly pacing to ~60 FPS
            long frameElapsed = System.nanoTime() - frameStart;
            long remainingMs = (TARGET_FRAME_NANOS - frameElapsed) / 1_000_000L;
            if (remainingMs > 1L) {
                try {
                    Thread.sleep(remainingMs);
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                    break;
                }
            }
        }
    }

    @Override
    public boolean onTouchEvent(MotionEvent event) {
        if (engine == null) return super.onTouchEvent(event);

        int action = event.getActionMasked();
        if (engine.getStatus() != GameStatus.PLAYING) {
            return true;
        }

        if (action == MotionEvent.ACTION_DOWN || action == MotionEvent.ACTION_POINTER_DOWN) {
            touchStartY = event.getY();
            fastFallTriggered = false;
            performClick();
            engine.pressJump();
            return true;
        } else if (action == MotionEvent.ACTION_MOVE) {
            if (!fastFallTriggered && (event.getY() - touchStartY) > 64f) {
                fastFallTriggered = true;
                engine.setFastFall(true);
            }
            return true;
        } else if (action == MotionEvent.ACTION_UP
                || action == MotionEvent.ACTION_POINTER_UP
                || action == MotionEvent.ACTION_CANCEL) {
            engine.releaseJump();
            if (fastFallTriggered) {
                engine.setFastFall(false);
                fastFallTriggered = false;
            }
            return true;
        }

        return super.onTouchEvent(event);
    }

    @Override
    public boolean performClick() {
        return super.performClick();
    }
}
