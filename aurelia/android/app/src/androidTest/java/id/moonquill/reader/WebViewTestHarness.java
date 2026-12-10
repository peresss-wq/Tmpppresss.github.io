package id.moonquill.reader;

import static org.junit.Assert.*;
import android.app.Activity;
import androidx.test.core.app.ActivityScenario;
import androidx.test.platform.app.InstrumentationRegistry;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;

/** Drives the actual bundled WebView and the real Capacitor bridge, not a fake. */
final class WebViewTestHarness implements AutoCloseable {
    private final ActivityScenario<MainActivity> scenario = ActivityScenario.launch(MainActivity.class);
    String eval(String script) throws Exception {
        AtomicReference<String> result = new AtomicReference<>();
        CountDownLatch latch = new CountDownLatch(1);
        scenario.onActivity(activity -> activity.getBridge().getWebView().evaluateJavascript(script, value -> {
            result.set(value); latch.countDown();
        }));
        if (!latch.await(15, TimeUnit.SECONDS)) throw new AssertionError("WebView did not respond");
        return result.get();
    }
    void awaitJs(String condition, long timeoutMillis) throws Exception {
        long deadline = System.currentTimeMillis() + timeoutMillis;
        while (System.currentTimeMillis() < deadline) {
            if ("true".equals(eval("Boolean(" + condition + ")"))) return;
            Thread.sleep(350);
        }
        throw new AssertionError("Timed out waiting for: " + condition);
    }
    void awaitApp() throws Exception {
        awaitJs("document.readyState === 'complete' && document.querySelector('input[type=file]') && window.Capacitor && window.Capacitor.nativePromise && window.Capacitor.PluginHeaders && window.Capacitor.PluginHeaders.some(x=>x.name==='MoonquillTranslate')", 45000);
    }
    JSONObject nativeCall(String method, JSONObject options, long timeoutMillis) throws Exception {
        String js = "window.__nativeTest=null;window.Capacitor.nativePromise('MoonquillTranslate'," + JSONObject.quote(method) + "," + options + ").then(v=>window.__nativeTest=JSON.stringify({ok:true,value:v||{}})).catch(e=>window.__nativeTest=JSON.stringify({ok:false,error:String(e)}));true";
        eval(js);
        awaitJs("window.__nativeTest!==null", timeoutMillis);
        String encoded = eval("window.__nativeTest");
        JSONObject result = new JSONObject(new JSONArray("[" + encoded + "]").getString(0));
        if (!result.getBoolean("ok")) fail("Native " + method + " failed: " + result.optString("error"));
        return result.optJSONObject("value");
    }
    Activity activity() {
        AtomicReference<Activity> out = new AtomicReference<>();
        scenario.onActivity(out::set);
        return out.get();
    }
    @Override public void close() { scenario.close(); }
}
