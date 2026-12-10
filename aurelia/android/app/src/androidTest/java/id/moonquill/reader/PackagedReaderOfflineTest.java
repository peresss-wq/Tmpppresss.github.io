package id.moonquill.reader;

import static org.junit.Assert.*;
import android.util.Base64;
import android.os.ParcelFileDescriptor;
import android.content.Context;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import org.junit.Test;
import org.junit.runner.RunWith;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;

@RunWith(AndroidJUnit4.class)
public class PackagedReaderOfflineTest {
    private void shell(String command) throws Exception {
        try (ParcelFileDescriptor ignored = InstrumentationRegistry.getInstrumentation().getUiAutomation().executeShellCommand(command)) { }
        Thread.sleep(2000);
    }
    @Test public void startsAndReadsPackagedBookWithoutNetwork() throws Exception {
        try {
            shell("svc wifi disable");
            shell("svc data disable");
        try (WebViewTestHarness web = new WebViewTestHarness()) {
            web.awaitApp();
            // WebView's navigator.onLine may report true even when the device has
            // no validated network; check Android connectivity instead.
            ConnectivityManager manager = (ConnectivityManager) web.activity().getSystemService(Context.CONNECTIVITY_SERVICE);
            long deadline = System.currentTimeMillis() + 15000;
            boolean online;
            do {
                Network network = manager.getActiveNetwork();
                NetworkCapabilities caps = network == null ? null : manager.getNetworkCapabilities(network);
                online = caps != null && caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
                    && caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED);
                if (online) Thread.sleep(500);
            } while (online && System.currentTimeMillis() < deadline);
            assertFalse("Expected no validated internet connection", online);
            byte[] data;
            try (InputStream in = InstrumentationRegistry.getInstrumentation().getContext().getAssets().open("two-chapter.epub"); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
                byte[] buf = new byte[4096]; int n; while ((n = in.read(buf)) != -1) out.write(buf, 0, n); data = out.toByteArray();
            }
            String base64 = Base64.encodeToString(data, Base64.NO_WRAP);
            String inject = "(()=>{let s=atob('"+base64+"'),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);let f=new File([a],'two-chapter.epub',{type:'application/epub+zip'}),d=new DataTransfer();d.items.add(f);let e=document.querySelector('input[type=file]');e.files=d.files;e.dispatchEvent(new Event('change',{bubbles:true}));return true})()";
            assertEquals("true", web.eval(inject));
            web.awaitJs("document.querySelector('button[aria-label=\"Read The Quiet Garden\"]')", 45000);
            web.eval("document.querySelector('button[aria-label=\"Read The Quiet Garden\"]').click();true");
            web.awaitJs("document.querySelector('.epub-host iframe')", 45000);
            web.awaitJs("document.querySelector('button[aria-label=\"Save bookmark\"]:not(:disabled)')", 45000);
            web.eval("document.querySelector('button[aria-label=\"Save bookmark\"]').click();true");
            web.awaitJs("document.body.textContent.includes('Place saved to bookmarks.')", 15000);
            web.eval("document.querySelector('button[aria-label=\"Back to library\"]').click();true");
            web.awaitJs("document.querySelector('button[aria-label=\"Read The Quiet Garden\"]')", 15000);
        }
        } finally {
            shell("svc wifi enable");
            shell("svc data enable");
        }
    }
}
