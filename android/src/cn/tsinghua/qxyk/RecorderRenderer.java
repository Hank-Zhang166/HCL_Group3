package cn.tsinghua.qxyk;

import android.graphics.Bitmap;
import android.opengl.EGL14;
import android.opengl.EGLConfig;
import android.opengl.EGLContext;
import android.opengl.EGLDisplay;
import android.opengl.EGLExt;
import android.opengl.EGLSurface;
import android.opengl.GLES20;
import android.opengl.GLUtils;
import android.view.Surface;

import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.FloatBuffer;

/** Copies the app bitmap into the hardware encoder without reading the device display. */
final class RecorderRenderer {
    private static final int EGL_RECORDABLE_ANDROID = 0x3142;
    private static final String VERTEX =
            "attribute vec2 pos; varying vec2 uv; void main() {"
            + "gl_Position=vec4(pos,0.0,1.0); uv=vec2(0.5+pos.x*0.5, 0.5-pos.y*0.5); }";
    private static final String FRAGMENT =
            "precision mediump float; uniform sampler2D frame; varying vec2 uv;"
            + "void main() { gl_FragColor=texture2D(frame,uv); }";

    private EGLDisplay display = EGL14.EGL_NO_DISPLAY;
    private EGLContext context = EGL14.EGL_NO_CONTEXT;
    private EGLSurface target = EGL14.EGL_NO_SURFACE;
    private final FloatBuffer vertices = ByteBuffer.allocateDirect(32)
            .order(ByteOrder.nativeOrder()).asFloatBuffer();
    private int width;
    private int height;

    void attach(Surface surface, int width, int height) {
        this.width = width;
        this.height = height;
        display = EGL14.eglGetDisplay(EGL14.EGL_DEFAULT_DISPLAY);
        require(display != EGL14.EGL_NO_DISPLAY
                && EGL14.eglInitialize(display, null, 0, null, 0), "EGL initialization");
        int[] attrs = {
                EGL14.EGL_RENDERABLE_TYPE, EGL14.EGL_OPENGL_ES2_BIT,
                EGL14.EGL_SURFACE_TYPE, EGL14.EGL_WINDOW_BIT,
                EGL14.EGL_RED_SIZE, 8, EGL14.EGL_GREEN_SIZE, 8, EGL14.EGL_BLUE_SIZE, 8,
                EGL_RECORDABLE_ANDROID, 1, EGL14.EGL_NONE
        };
        EGLConfig[] configs = new EGLConfig[1];
        int[] count = new int[1];
        require(EGL14.eglChooseConfig(display, attrs, 0, configs, 0, 1, count, 0)
                && count[0] > 0, "EGL encoder configuration");
        int[] version = {EGL14.EGL_CONTEXT_CLIENT_VERSION, 2, EGL14.EGL_NONE};
        context = EGL14.eglCreateContext(display, configs[0], EGL14.EGL_NO_CONTEXT, version, 0);
        require(context != EGL14.EGL_NO_CONTEXT, "EGL context");
        target = EGL14.eglCreateWindowSurface(display, configs[0], surface,
                                             new int[]{EGL14.EGL_NONE}, 0);
        require(target != EGL14.EGL_NO_SURFACE
                && EGL14.eglMakeCurrent(display, target, target, context), "EGL encoder surface");

        int program = GLES20.glCreateProgram();
        GLES20.glAttachShader(program, shader(GLES20.GL_VERTEX_SHADER, VERTEX));
        GLES20.glAttachShader(program, shader(GLES20.GL_FRAGMENT_SHADER, FRAGMENT));
        GLES20.glLinkProgram(program);
        int[] linked = new int[1];
        GLES20.glGetProgramiv(program, GLES20.GL_LINK_STATUS, linked, 0);
        require(linked[0] == 1, GLES20.glGetProgramInfoLog(program));
        GLES20.glUseProgram(program);

        vertices.put(new float[]{-1, -1, 1, -1, -1, 1, 1, 1}).position(0);
        int position = GLES20.glGetAttribLocation(program, "pos");
        GLES20.glEnableVertexAttribArray(position);
        GLES20.glVertexAttribPointer(position, 2, GLES20.GL_FLOAT, false, 0, vertices);
        int[] texture = new int[1];
        GLES20.glGenTextures(1, texture, 0);
        int tex = GLES20.GL_TEXTURE_2D;
        GLES20.glBindTexture(tex, texture[0]);
        GLES20.glTexParameteri(tex, GLES20.GL_TEXTURE_MIN_FILTER, GLES20.GL_LINEAR);
        GLES20.glTexParameteri(tex, GLES20.GL_TEXTURE_MAG_FILTER, GLES20.GL_LINEAR);
        GLES20.glTexParameteri(tex, GLES20.GL_TEXTURE_WRAP_S, GLES20.GL_CLAMP_TO_EDGE);
        GLES20.glTexParameteri(tex, GLES20.GL_TEXTURE_WRAP_T, GLES20.GL_CLAMP_TO_EDGE);
        GLES20.glTexImage2D(tex, 0, GLES20.GL_RGBA, width, height, 0,
                            GLES20.GL_RGBA, GLES20.GL_UNSIGNED_BYTE, null);
        GLES20.glClearColor(.96f, .95f, .97f, 1f);
        require(GLES20.glGetError() == GLES20.GL_NO_ERROR, "GL encoder setup");
    }

    void draw(Bitmap frame, int visibleWidth, int visibleHeight) {
        // PixelCopy scales to the reusable buffer. Reapply the current aspect ratio, anchoring
        // at the top and leaving a neutral background where the system keyboard covers the UI.
        double fit = Math.min((double) width / visibleWidth, (double) height / visibleHeight);
        int w = (int) Math.round(fit * visibleWidth);
        int h = (int) Math.round(fit * visibleHeight);
        GLES20.glClear(GLES20.GL_COLOR_BUFFER_BIT);
        GLES20.glViewport((width - w) / 2, height - h, w, h);
        GLUtils.texSubImage2D(GLES20.GL_TEXTURE_2D, 0, 0, 0, frame);
        GLES20.glDrawArrays(GLES20.GL_TRIANGLE_STRIP, 0, 4);
        require(GLES20.glGetError() == GLES20.GL_NO_ERROR, "Video texture upload");
        EGLExt.eglPresentationTimeANDROID(display, target, System.nanoTime());
        require(EGL14.eglSwapBuffers(display, target), "Video frame submission");
    }

    private static int shader(int type, String source) {
        int id = GLES20.glCreateShader(type);
        GLES20.glShaderSource(id, source);
        GLES20.glCompileShader(id);
        int[] status = new int[1];
        GLES20.glGetShaderiv(id, GLES20.GL_COMPILE_STATUS, status, 0);
        require(status[0] == 1, GLES20.glGetShaderInfoLog(id));
        return id;
    }

    private static void require(boolean ok, String message) {
        if (!ok) throw new IllegalStateException(message);
    }

    void release() {
        if (display == EGL14.EGL_NO_DISPLAY) return;
        EGL14.eglMakeCurrent(display, EGL14.EGL_NO_SURFACE, EGL14.EGL_NO_SURFACE,
                             EGL14.EGL_NO_CONTEXT);
        if (target != EGL14.EGL_NO_SURFACE) EGL14.eglDestroySurface(display, target);
        if (context != EGL14.EGL_NO_CONTEXT) EGL14.eglDestroyContext(display, context);
        EGL14.eglReleaseThread();
        EGL14.eglTerminate(display);
    }
}
