package app.catcher.register;

import ai.onnxruntime.OnnxTensor;
import ai.onnxruntime.OrtEnvironment;
import ai.onnxruntime.OrtException;
import ai.onnxruntime.OrtLoggingLevel;
import ai.onnxruntime.OrtSession;
import android.content.res.AssetFileDescriptor;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Rect;
import android.util.Base64;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.FileInputStream;
import java.io.IOException;
import java.nio.FloatBuffer;
import java.nio.MappedByteBuffer;
import java.nio.channels.FileChannel;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(name = "CodeReader")
public class CodeReaderPlugin extends Plugin {

    private static final String MODEL = "ddddocr.onnx";
    private static final int HEIGHT = 64;

    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private final OrtEnvironment environment = OrtEnvironment.getEnvironment();
    private OrtSession session;

    private interface Task {
        void run() throws IOException, OrtException;
    }

    @PluginMethod
    public void prepare(PluginCall call) {
        run(call, () -> {
            openSession();
            call.resolve();
        });
    }

    @PluginMethod
    public void read(PluginCall call) {
        run(call, () -> call.resolve(new JSObject().put("code", recognize(decodeImage(call.getString("image", ""))))));
    }

    @Override
    protected void handleOnDestroy() {
        worker.execute(() -> {
            try {
                if (session != null) session.close();
            } catch (OrtException ignored) {
                session = null;
            }
        });
        worker.shutdown();
    }

    private void run(PluginCall call, Task task) {
        worker.execute(() -> {
            try {
                task.run();
            } catch (IOException | OrtException | RuntimeException error) {
                call.reject(error.getMessage());
            }
        });
    }

    private OrtSession openSession() throws IOException, OrtException {
        if (session == null) {
            try (
                AssetFileDescriptor asset = getContext().getAssets().openFd(MODEL);
                FileInputStream input = asset.createInputStream();
                FileChannel channel = input.getChannel()
            ) {
                MappedByteBuffer model = channel.map(FileChannel.MapMode.READ_ONLY, asset.getStartOffset(), asset.getLength());
                OrtSession.SessionOptions options = new OrtSession.SessionOptions();
                options.setSessionLogLevel(OrtLoggingLevel.ORT_LOGGING_LEVEL_ERROR);
                session = environment.createSession(model, options);
            }
        }
        return session;
    }

    private static Bitmap decodeImage(String dataUrl) {
        byte[] bytes = Base64.decode(dataUrl.substring(dataUrl.indexOf(',') + 1), Base64.DEFAULT);
        Bitmap image = BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
        if (image == null) throw new IllegalArgumentException("Unsupported image");
        return image;
    }

    private String recognize(Bitmap image) throws IOException, OrtException {
        OrtSession opened = openSession();
        int width = Math.max(1, image.getWidth() * HEIGHT / image.getHeight());
        long[] shape = { 1, 1, HEIGHT, width };
        try (
            OnnxTensor input = OnnxTensor.createTensor(environment, FloatBuffer.wrap(toGrayscale(image, width)), shape);
            OrtSession.Result result = opened.run(Map.of(opened.getInputNames().iterator().next(), input))
        ) {
            OnnxTensor output = (OnnxTensor) result.get(0);
            long[] outputShape = output.getInfo().getShape();
            return DigitDecoder.decode(output.getFloatBuffer(), (int) outputShape[outputShape.length - 1]);
        }
    }

    private static float[] toGrayscale(Bitmap image, int width) {
        Bitmap scaled = Bitmap.createBitmap(width, HEIGHT, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(scaled);
        canvas.drawColor(Color.WHITE);
        canvas.drawBitmap(image, null, new Rect(0, 0, width, HEIGHT), new Paint(Paint.FILTER_BITMAP_FLAG));
        int[] colors = new int[width * HEIGHT];
        scaled.getPixels(colors, 0, width, 0, 0, width, HEIGHT);
        float[] pixels = new float[colors.length];
        for (int index = 0; index < colors.length; index++) {
            int color = colors[index];
            pixels[index] = (Color.red(color) * 0.299f + Color.green(color) * 0.587f + Color.blue(color) * 0.114f) / 255;
        }
        return pixels;
    }
}
