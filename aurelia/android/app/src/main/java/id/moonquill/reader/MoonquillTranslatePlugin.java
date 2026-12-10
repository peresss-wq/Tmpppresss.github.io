package id.moonquill.reader;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.mlkit.common.model.DownloadConditions;
import com.google.mlkit.common.model.RemoteModelManager;
import com.google.mlkit.nl.translate.TranslateLanguage;
import com.google.mlkit.nl.translate.TranslateRemoteModel;
import com.google.mlkit.nl.translate.Translation;
import com.google.mlkit.nl.translate.Translator;
import com.google.mlkit.nl.translate.TranslatorOptions;

/** Small, deliberately restricted bridge: Indonesian output, English or Korean input.
 * No translation method initiates a model download. Each client is closed on completion. */
@CapacitorPlugin(name = "MoonquillTranslate")
public class MoonquillTranslatePlugin extends Plugin {
    private boolean sourceAllowed(String source) {
        return TranslateLanguage.ENGLISH.equals(source) || TranslateLanguage.KOREAN.equals(source);
    }
    private boolean modelAllowed(String code) {
        return TranslateLanguage.KOREAN.equals(code) || TranslateLanguage.INDONESIAN.equals(code);
    }
    private Translator client(String source) {
        return Translation.getClient(new TranslatorOptions.Builder()
            .setSourceLanguage(source).setTargetLanguage(TranslateLanguage.INDONESIAN).build());
    }
    @PluginMethod
    public void getModels(PluginCall call) {
        RemoteModelManager.getInstance().getDownloadedModels(TranslateRemoteModel.class)
            .addOnSuccessListener(models -> {
                JSArray codes = new JSArray();
                // English is built into ML Kit, and cannot be downloaded or deleted.
                codes.put(TranslateLanguage.ENGLISH);
                for (TranslateRemoteModel model : models) {
                    String language = model.getLanguage();
                    if (modelAllowed(language)) codes.put(language);
                }
                JSObject result = new JSObject();
                result.put("models", codes);
                call.resolve(result);
            })
            .addOnFailureListener(error -> call.reject("Unable to check language models.", error));
    }
    @PluginMethod
    public void download(PluginCall call) {
        String source = call.getString("source");
        if (!sourceAllowed(source)) { call.reject("Unsupported source language."); return; }
        final Translator translator = client(source);
        // Wifi only. ML Kit may keep waiting for Wi-Fi; never claim download progress.
        DownloadConditions conditions = new DownloadConditions.Builder().requireWifi().build();
        translator.downloadModelIfNeeded(conditions)
            .addOnSuccessListener(unused -> { translator.close(); call.resolve(); })
            .addOnFailureListener(error -> { translator.close(); call.reject("Language download failed.", error); });
    }
    @PluginMethod
    public void translate(PluginCall call) {
        String source = call.getString("source");
        String text = call.getString("text");
        if (!sourceAllowed(source)) { call.reject("Unsupported source language."); return; }
        if (text == null || text.trim().isEmpty() || text.length() > 2200) {
            call.reject("Text must contain between 1 and 2200 UTF-16 code units."); return;
        }
        final Translator translator = client(source);
        translator.translate(text)
            .addOnSuccessListener(translated -> {
                translator.close();
                JSObject result = new JSObject(); result.put("text", translated); call.resolve(result);
            })
            .addOnFailureListener(error -> { translator.close(); call.reject("Translation failed. Check language models and try again.", error); });
    }
    @PluginMethod
    public void deleteModel(PluginCall call) {
        String language = call.getString("language");
        if (!modelAllowed(language)) { call.reject("Unsupported language model."); return; }
        TranslateRemoteModel model = new TranslateRemoteModel.Builder(language).build();
        RemoteModelManager.getInstance().deleteDownloadedModel(model)
            .addOnSuccessListener(unused -> call.resolve())
            .addOnFailureListener(error -> call.reject("Could not delete the language model.", error));
    }
}
