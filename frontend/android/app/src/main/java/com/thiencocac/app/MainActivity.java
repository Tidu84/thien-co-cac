package com.thiencocac.app;

import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Matrix;
import android.media.ExifInterface;
import android.net.Uri;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import com.getcapacitor.BridgeActivity;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {
    private TextToSpeech textToSpeech;
    private boolean ttsReady = false;
    private volatile String lastExpectedUtteranceId = "";
    private ActivityResultLauncher<Intent> photoPickerLauncher;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Đăng ký bộ nhận kết quả chọn ảnh trước khi Activity hoàn tất khởi tạo
        photoPickerLauncher = registerForActivityResult(
            new ActivityResultContracts.StartActivityForResult(),
            result -> {
                WebView wv = this.bridge != null ? this.bridge.getWebView() : null;
                if (wv == null) return;
                if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null) {
                    evalJs(wv, "window.__onAndroidPhotoLoading && window.__onAndroidPhotoLoading(false)");
                    return;
                }
                Uri uri = result.getData().getData();
                if (uri == null && result.getData().getClipData() != null && result.getData().getClipData().getItemCount() > 0) {
                    uri = result.getData().getClipData().getItemAt(0).getUri();
                }
                if (uri == null) {
                    evalJs(wv, "window.__onAndroidPhotoError && window.__onAndroidPhotoError('Chưa lấy được ảnh bạn vừa chọn. Bạn thử chọn lại tấm khác nhé.')");
                    return;
                }
                final Uri pickedUri = uri;
                evalJs(wv, "window.__onAndroidPhotoLoading && window.__onAndroidPhotoLoading(true)");
                new Thread(() -> decodeAndSendPhoto(wv, pickedUri)).start();
            }
        );

        super.onCreate(savedInstanceState);
        try {
            WebView webView = this.bridge.getWebView();
            if (webView != null) {
                WebSettings settings = webView.getSettings();
                // 1. Khóa tỷ lệ chữ 100% tránh tràn vỡ giao diện khi thiết bị dùng font chữ hệ thống lớn
                settings.setTextZoom(100);
                // 2. Cho phép phát âm thanh tự động không bị Android WebView chặn gesture
                settings.setMediaPlaybackRequiresUserGesture(false);
                settings.setAllowFileAccess(true);
                settings.setDomStorageEnabled(true);
                settings.setDatabaseEnabled(true);

                // 3. Nếu vừa cài đè bản APK mới (lastUpdateTime thay đổi), xóa đệm tài nguyên WebView cũ (giữ nguyên dữ liệu hồ sơ localStorage)
                refreshCacheOnApkUpdate(webView);

                // 4. Khởi tạo Android Native Text-To-Speech và cầu nối chọn ảnh (hỗ trợ Google Photos đám mây, HEIC...)
                initNativeTTS(webView);
                initPhotoBridge(webView);
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    private void refreshCacheOnApkUpdate(final WebView webView) {
        try {
            PackageInfo pInfo = getPackageManager().getPackageInfo(getPackageName(), 0);
            long updatedAt = pInfo.lastUpdateTime;
            SharedPreferences prefs = getSharedPreferences("tcc_build_meta", MODE_PRIVATE);
            long lastSeen = prefs.getLong("apk_updated_at", 0L);
            if (updatedAt != lastSeen) {
                prefs.edit().putLong("apk_updated_at", updatedAt).apply();
                if (lastSeen != 0L) {
                    webView.clearCache(true);
                    webView.reload();
                }
            }
        } catch (Exception ignored) {}
    }

    private void evalJs(final WebView webView, final String script) {
        runOnUiThread(() -> {
            try {
                webView.evaluateJavascript(script, null);
            } catch (Exception ignored) {}
        });
    }

    private void initPhotoBridge(final WebView webView) {
        webView.addJavascriptInterface(new Object() {
            @JavascriptInterface
            public void pickPhoto() {
                runOnUiThread(() -> {
                    try {
                        Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
                        intent.setType("image/*");
                        intent.addCategory(Intent.CATEGORY_OPENABLE);
                        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        photoPickerLauncher.launch(Intent.createChooser(intent, "Chọn ảnh để xem"));
                    } catch (Exception e) {
                        evalJs(webView, "window.__onAndroidPhotoError && window.__onAndroidPhotoError('Không mở được thư viện ảnh trên máy.')");
                    }
                });
            }
        }, "AndroidPhotoBridge");
    }

    /**
     * Đọc luồng ảnh từ bất kỳ nguồn nào trên Android (Google Photos đám mây, Drive, Zalo, Thư viện máy, HEIC/WebP/PNG/JPG),
     * tự xoay đúng chiều EXIF và thu nhỏ về JPEG <= 1024px gọn nhẹ trước khi đưa lên giao diện.
     */
    private void decodeAndSendPhoto(final WebView webView, final Uri uri) {
        try {
            byte[] rawBytes;
            try (InputStream is = getContentResolver().openInputStream(uri)) {
                if (is == null) {
                    evalJs(webView, "window.__onAndroidPhotoError && window.__onAndroidPhotoError('Không đọc được ảnh từ ứng dụng này. Bạn đợi ảnh tải về máy rồi chọn lại nhé.')");
                    return;
                }
                ByteArrayOutputStream buffer = new ByteArrayOutputStream();
                byte[] chunk = new byte[16384];
                int nRead;
                int total = 0;
                int maxBytes = 32 * 1024 * 1024; // trần an toàn 32 MB
                while ((nRead = is.read(chunk, 0, chunk.length)) != -1) {
                    total += nRead;
                    if (total > maxBytes) {
                        evalJs(webView, "window.__onAndroidPhotoError && window.__onAndroidPhotoError('Tấm ảnh này quá nặng. Bạn chọn tấm ảnh chụp thông thường nhé.')");
                        return;
                    }
                    buffer.write(chunk, 0, nRead);
                }
                rawBytes = buffer.toByteArray();
            }

            if (rawBytes.length == 0) {
                evalJs(webView, "window.__onAndroidPhotoError && window.__onAndroidPhotoError('Ảnh trên Google Photos chưa tải kịp về máy. Bạn kiểm tra mạng rồi chọn lại nhé.')");
                return;
            }

            // Đọc hướng xoay EXIF (nếu có)
            int rotationDeg = 0;
            try {
                ExifInterface exif = new ExifInterface(new ByteArrayInputStream(rawBytes));
                int ori = exif.getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL);
                if (ori == ExifInterface.ORIENTATION_ROTATE_90) rotationDeg = 90;
                else if (ori == ExifInterface.ORIENTATION_ROTATE_180) rotationDeg = 180;
                else if (ori == ExifInterface.ORIENTATION_ROTATE_270) rotationDeg = 270;
            } catch (Exception ignored) {}

            // Đo kích thước ảnh gốc trước để giảm RAM khi giải mã ảnh 48MP/64MP
            BitmapFactory.Options bounds = new BitmapFactory.Options();
            bounds.inJustDecodeBounds = true;
            BitmapFactory.decodeByteArray(rawBytes, 0, rawBytes.length, bounds);
            int maxSide = 1024;
            int sample = 1;
            if (bounds.outWidth > 0 && bounds.outHeight > 0) {
                int longest = Math.max(bounds.outWidth, bounds.outHeight);
                while (longest / (sample * 2) >= maxSide) {
                    sample *= 2;
                }
            }

            BitmapFactory.Options opts = new BitmapFactory.Options();
            opts.inSampleSize = sample;
            Bitmap decoded = BitmapFactory.decodeByteArray(rawBytes, 0, rawBytes.length, opts);
            if (decoded == null) {
                evalJs(webView, "window.__onAndroidPhotoError && window.__onAndroidPhotoError('Định dạng ảnh này máy chưa đọc được. Bạn chọn ảnh chụp JPG hoặc PNG nhé.')");
                return;
            }

            // Xoay đúng chiều và thu nhỏ chính xác về cạnh dài nhất <= 1024px
            int srcW = decoded.getWidth();
            int srcH = decoded.getHeight();
            int rotW = (rotationDeg == 90 || rotationDeg == 270) ? srcH : srcW;
            int rotH = (rotationDeg == 90 || rotationDeg == 270) ? srcW : srcH;
            float scale = Math.min(1f, (float) maxSide / (float) Math.max(rotW, rotH));

            Matrix matrix = new Matrix();
            if (rotationDeg != 0) {
                matrix.postRotate(rotationDeg);
            }
            if (scale < 1f) {
                matrix.postScale(scale, scale);
            }

            Bitmap transformed = Bitmap.createBitmap(decoded, 0, 0, srcW, srcH, matrix, true);
            if (transformed != decoded) {
                decoded.recycle();
            }

            // Vẽ lên nền trắng phòng ảnh PNG trong suốt rồi xuất ra JPEG gọn nhẹ
            Bitmap flat = Bitmap.createBitmap(transformed.getWidth(), transformed.getHeight(), Bitmap.Config.ARGB_8888);
            Canvas canvas = new Canvas(flat);
            canvas.drawColor(Color.WHITE);
            canvas.drawBitmap(transformed, 0f, 0f, null);
            transformed.recycle();

            ByteArrayOutputStream jpegOut = new ByteArrayOutputStream();
            flat.compress(Bitmap.CompressFormat.JPEG, 86, jpegOut);
            flat.recycle();

            String b64 = Base64.encodeToString(jpegOut.toByteArray(), Base64.NO_WRAP);
            String dataUrl = "data:image/jpeg;base64," + b64;
            String quoted = JSONObject.quote(dataUrl);
            evalJs(webView, "window.__onAndroidPhotoPicked && window.__onAndroidPhotoPicked(" + quoted + ")");
        } catch (OutOfMemoryError oom) {
            evalJs(webView, "window.__onAndroidPhotoError && window.__onAndroidPhotoError('Ảnh quá lớn so với bộ nhớ máy. Bạn chọn tấm ảnh nhẹ hơn nhé.')");
        } catch (Exception e) {
            evalJs(webView, "window.__onAndroidPhotoError && window.__onAndroidPhotoError('Chưa nạp được ảnh này. Bạn thử chọn lại tấm khác nhé.')");
        }
    }

    private List<String> splitTtsChunks(String text, int maxLen) {
        List<String> out = new ArrayList<>();
        if (text == null) return out;
        String trimmed = text.trim();
        if (trimmed.isEmpty()) return out;
        if (trimmed.length() <= maxLen) {
            out.add(trimmed);
            return out;
        }
        String[] sentences = trimmed.split("(?<=[.!?…\\n])\\s+");
        StringBuilder cur = new StringBuilder();
        for (String s : sentences) {
            if (s.isEmpty()) continue;
            if (cur.length() + s.length() + 1 <= maxLen) {
                if (cur.length() > 0) cur.append(' ');
                cur.append(s);
            } else {
                if (cur.length() > 0) {
                    out.add(cur.toString());
                    cur.setLength(0);
                }
                int idx = 0;
                while (idx < s.length()) {
                    int end = Math.min(idx + maxLen, s.length());
                    out.add(s.substring(idx, end));
                    idx = end;
                }
            }
        }
        if (cur.length() > 0) out.add(cur.toString());
        return out;
    }

    private void initNativeTTS(final WebView webView) {
        try {
            textToSpeech = new TextToSpeech(this, status -> {
                if (status == TextToSpeech.SUCCESS) {
                    int result = textToSpeech.setLanguage(new Locale("vi", "VN"));
                    if (result == TextToSpeech.LANG_MISSING_DATA || result == TextToSpeech.LANG_NOT_SUPPORTED) {
                        textToSpeech.setLanguage(Locale.getDefault());
                    }
                    ttsReady = true;
                }
            });

            textToSpeech.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                @Override
                public void onStart(String utteranceId) {
                    if (utteranceId != null && utteranceId.endsWith("_0")) {
                        evalJs(webView, "window.__onAndroidTTSStart && window.__onAndroidTTSStart()");
                    }
                }

                @Override
                public void onDone(String utteranceId) {
                    if (utteranceId != null && utteranceId.equals(lastExpectedUtteranceId)) {
                        evalJs(webView, "window.__onAndroidTTSEnd && window.__onAndroidTTSEnd()");
                    }
                }

                @Override
                public void onError(String utteranceId) {
                    evalJs(webView, "window.__onAndroidTTSError && window.__onAndroidTTSError()");
                }
            });

            // Cầu nối Javascript Interface cho WebView
            webView.addJavascriptInterface(new Object() {
                @JavascriptInterface
                public boolean isAvailable() {
                    return ttsReady;
                }

                @JavascriptInterface
                public void speak(String text, float rate, float pitch) {
                    speakWithGender(text, rate, pitch, "neutral");
                }

                @JavascriptInterface
                public void speakWithGender(String text, float rate, float pitch, String gender) {
                    if (textToSpeech != null && ttsReady) {
                        try {
                            Set<Voice> voices = textToSpeech.getVoices();
                            if (voices != null) {
                                for (Voice v : voices) {
                                    if (v.getLocale() != null && "vi".equals(v.getLocale().getLanguage())) {
                                        String vName = v.getName().toLowerCase(Locale.ROOT);
                                        if ("male".equalsIgnoreCase(gender) && (vName.contains("male") || vName.contains("nam"))) {
                                            textToSpeech.setVoice(v);
                                            break;
                                        } else if ("female".equalsIgnoreCase(gender) && (vName.contains("female") || vName.contains("nu") || vName.contains("hoa"))) {
                                            textToSpeech.setVoice(v);
                                            break;
                                        }
                                    }
                                }
                            }
                            textToSpeech.setSpeechRate(rate);
                            textToSpeech.setPitch(pitch);
                            List<String> chunks = splitTtsChunks(text, 2500);
                            if (chunks.isEmpty()) return;
                            long batch = System.currentTimeMillis();
                            lastExpectedUtteranceId = "Utt_" + batch + "_" + (chunks.size() - 1);
                            for (int i = 0; i < chunks.size(); i++) {
                                String uid = "Utt_" + batch + "_" + i;
                                int queueMode = (i == 0) ? TextToSpeech.QUEUE_FLUSH : TextToSpeech.QUEUE_ADD;
                                textToSpeech.speak(chunks.get(i), queueMode, null, uid);
                            }
                        } catch (Exception e) {
                            e.printStackTrace();
                        }
                    }
                }

                @JavascriptInterface
                public void stop() {
                    if (textToSpeech != null) {
                        try {
                            lastExpectedUtteranceId = "";
                            textToSpeech.stop();
                        } catch (Exception ignored) {}
                    }
                }
            }, "AndroidNativeTTS");
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    @Override
    public void onDestroy() {
        if (textToSpeech != null) {
            try {
                textToSpeech.stop();
                textToSpeech.shutdown();
            } catch (Exception ignored) {}
        }
        super.onDestroy();
    }
}
