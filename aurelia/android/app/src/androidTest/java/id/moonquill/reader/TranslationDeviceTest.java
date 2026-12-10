package id.moonquill.reader;

import static org.junit.Assert.*;
import android.content.Context;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.os.ParcelFileDescriptor;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;

@RunWith(AndroidJUnit4.class)
public class TranslationDeviceTest {
    private void shell(String command) throws Exception {
        try (ParcelFileDescriptor ignored = InstrumentationRegistry.getInstrumentation().getUiAutomation().executeShellCommand(command)) { /* Wait for shell descriptor to close. */ }
        Thread.sleep(2000);
    }
    private boolean hasUsableNetwork(Context context) {
        ConnectivityManager manager = (ConnectivityManager) context.getSystemService(Context.CONNECTIVITY_SERVICE);
        Network network = manager.getActiveNetwork();
        NetworkCapabilities caps = network == null ? null : manager.getNetworkCapabilities(network);
        return caps != null && caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) && caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED);
    }
    @Test public void downloadsAndTranslatesBothLanguagesWithNetworkDisabled() throws Exception {
        try (WebViewTestHarness web = new WebViewTestHarness()) {
            web.awaitApp();
            // Explicit test actions using synthetic phrases; no user book content is sent.
            web.nativeCall("download", new JSONObject().put("source", "en"), 300000);
            web.nativeCall("download", new JSONObject().put("source", "ko"), 300000);
            JSONObject models = web.nativeCall("getModels", new JSONObject(), 20000);
            String list = models.getJSONArray("models").toString();
            assertTrue("Expected installed Indonesian model: " + list, list.contains("id"));
            assertTrue("Expected installed Korean model: " + list, list.contains("ko"));
            try {
                shell("svc wifi disable"); shell("svc data disable");
                long deadline = System.currentTimeMillis() + 15000;
                while (hasUsableNetwork(web.activity()) && System.currentTimeMillis() < deadline) Thread.sleep(500);
                assertFalse("Expected no validated internet connection", hasUsableNetwork(web.activity()));
                JSONObject en = web.nativeCall("translate", new JSONObject().put("source", "en").put("text", "Good morning, my friend."), 120000);
                JSONObject ko = web.nativeCall("translate", new JSONObject().put("source", "ko").put("text", "안녕하세요, 좋은 아침입니다."), 120000);
                String enText = en.getString("text"), koText = ko.getString("text");
                assertFalse(enText.trim().isEmpty()); assertFalse(koText.trim().isEmpty());
                assertNotEquals("Good morning, my friend.", enText); assertNotEquals("안녕하세요, 좋은 아침입니다.", koText);
            } finally { shell("svc wifi enable"); shell("svc data enable"); }
        }
    }
}
