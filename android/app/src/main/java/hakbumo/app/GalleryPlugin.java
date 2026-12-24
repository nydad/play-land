package hakbumo.app;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.IOException;
import java.io.OutputStream;

/**
 * 졸업 편지 그림을 사진첩에 넣는다. 안드로이드 10 부터는 내가 만든 사진을 넣는 데 권한이 필요 없다.
 * 그보다 낮은 판에서는 권한을 받아야 하므로 하지 않고 거절한다. native.js 가 대신 보내기 창을 연다.
 */
@CapacitorPlugin(name = "Gallery")
public class GalleryPlugin extends Plugin {

    @PluginMethod
    public void save(PluginCall call) {
        String name = call.getString("name");
        String type = call.getString("type", "image/png");
        String data = call.getString("data");
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            call.unavailable("안드로이드 10 부터 된다");
            return;
        }
        if (name == null || data == null || !type.startsWith("image/")) {
            call.reject("그림의 name 과 data 가 있어야 한다");
            return;
        }
        ContentResolver resolver = getContext().getContentResolver();
        ContentValues row = new ContentValues();
        row.put(MediaStore.Images.Media.DISPLAY_NAME, name);
        row.put(MediaStore.Images.Media.MIME_TYPE, type);
        row.put(
            MediaStore.Images.Media.RELATIVE_PATH,
            Environment.DIRECTORY_PICTURES + "/" + getContext().getString(R.string.app_name)
        );
        row.put(MediaStore.Images.Media.IS_PENDING, 1);
        Uri spot = null;
        try {
            spot = resolver.insert(MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), row);
            if (spot == null) throw new IOException("사진첩이 자리를 내주지 않았다");
            try (OutputStream out = resolver.openOutputStream(spot)) {
                if (out == null) throw new IOException("사진첩에 쓸 수 없다");
                out.write(Base64.decode(data, Base64.DEFAULT));
            }
            ContentValues done = new ContentValues();
            done.put(MediaStore.Images.Media.IS_PENDING, 0);
            resolver.update(spot, done, null, null);
            call.resolve();
        } catch (IOException | RuntimeException e) {
            if (spot != null) resolver.delete(spot, null, null);
            call.reject("사진첩에 저장하지 못했다", e);
        }
    }
}
