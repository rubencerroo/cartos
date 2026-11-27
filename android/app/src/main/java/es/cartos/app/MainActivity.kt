package es.cartos.app

import android.Manifest
import android.annotation.SuppressLint
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.pm.ActivityInfo
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.provider.MediaStore
import android.util.Base64
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.PermissionRequest
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.FileProvider
import java.io.File

// La app es la web de Cartos (Cloudflare Pages) dentro de un WebView; el service worker la deja offline.
class MainActivity : ComponentActivity() {
    private lateinit var web: WebView
    private var pending: PermissionRequest? = null
    // Cámara (QR, vídeo de ¿Quién soy?) y micrófono: se piden los permisos Android cuando la web los solicita.
    private val askPerms = registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { res ->
        pending?.let { req -> grantAllowed(req) }
        pending = null
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        web = WebView(this)
        setContentView(web)
        web.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            mediaPlaybackRequiresUserGesture = false
            cacheMode = WebSettings.LOAD_DEFAULT
        }
        web.addJavascriptInterface(Native(this), "CartosNative")
        val host = Uri.parse(BuildConfig.WEB_URL).host
        web.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, req: WebResourceRequest) = req.url.host != host && req.url.scheme != "file"
            override fun onReceivedError(view: WebView, req: WebResourceRequest, err: WebResourceError) {
                if (req.isForMainFrame) view.loadUrl("file:///android_asset/offline.html")
            }
        }
        web.webChromeClient = object : WebChromeClient() {
            override fun onPermissionRequest(req: PermissionRequest) {
                if (req.origin.host != host) return req.deny()
                val missing = androidPerms(req).filter { checkSelfPermission(it) != PackageManager.PERMISSION_GRANTED }
                if (missing.isEmpty()) grantAllowed(req) else { pending = req; askPerms.launch(missing.toTypedArray()) }
            }
        }
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() { if (web.canGoBack()) web.goBack() else finish() }
        })
        if (savedInstanceState != null) web.restoreState(savedInstanceState) else web.loadUrl(BuildConfig.WEB_URL)
    }

    private fun androidPerms(req: PermissionRequest) = req.resources.mapNotNull {
        when (it) {
            PermissionRequest.RESOURCE_VIDEO_CAPTURE -> Manifest.permission.CAMERA
            PermissionRequest.RESOURCE_AUDIO_CAPTURE -> Manifest.permission.RECORD_AUDIO
            else -> null
        }
    }

    // Concede a la web solo los recursos cuyo permiso Android está dado (p. ej. vídeo sin audio si deniegan el micro)
    private fun grantAllowed(req: PermissionRequest) {
        val ok = req.resources.filter {
            when (it) {
                PermissionRequest.RESOURCE_VIDEO_CAPTURE -> checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED
                PermissionRequest.RESOURCE_AUDIO_CAPTURE -> checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED
                else -> false
            }
        }
        if (ok.isEmpty()) req.deny() else req.grant(ok.toTypedArray())
    }

    override fun onSaveInstanceState(out: Bundle) { super.onSaveInstanceState(out); web.saveState(out) }
}

// Puente para la web (window.CartosNative). El WebView no implementa navigator.vibrate, ni descargas de blobs,
// ni navigator.share con archivos, así que la web los pide aquí.
class Native(private val act: ComponentActivity) {
    @JavascriptInterface
    fun vibrate(ms: Long) {
        val v = if (Build.VERSION.SDK_INT >= 31) (act.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as VibratorManager).defaultVibrator
        else @Suppress("DEPRECATION") (act.getSystemService(Context.VIBRATOR_SERVICE) as Vibrator)
        if (Build.VERSION.SDK_INT >= 26) v.vibrate(VibrationEffect.createOneShot(ms.coerceIn(1, 3000), VibrationEffect.DEFAULT_AMPLITUDE))
        else @Suppress("DEPRECATION") v.vibrate(ms)
    }

    // "landscape" bloquea en horizontal (girable 180°); cualquier otro valor libera la orientación.
    @JavascriptInterface
    fun setOrientation(mode: String) = act.runOnUiThread {
        act.requestedOrientation = if (mode == "landscape") ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE else ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED
    }

    // Guarda un archivo (base64) en la galería si es imagen/vídeo, o en Descargas si no. Devuelve true si fue bien.
    @JavascriptInterface
    fun saveFile(b64: String, name: String, mime: String): Boolean = try {
        val bytes = Base64.decode(b64, Base64.DEFAULT)
        val (coll, dir) = when {
            mime.startsWith("video/") -> (if (Build.VERSION.SDK_INT >= 29) MediaStore.Video.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY) else MediaStore.Video.Media.EXTERNAL_CONTENT_URI) to Environment.DIRECTORY_MOVIES
            mime.startsWith("image/") -> (if (Build.VERSION.SDK_INT >= 29) MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY) else MediaStore.Images.Media.EXTERNAL_CONTENT_URI) to Environment.DIRECTORY_PICTURES
            else -> (if (Build.VERSION.SDK_INT >= 29) MediaStore.Downloads.EXTERNAL_CONTENT_URI else MediaStore.Files.getContentUri("external")) to Environment.DIRECTORY_DOWNLOADS
        }
        val values = ContentValues().apply {
            put(MediaStore.MediaColumns.DISPLAY_NAME, name)
            put(MediaStore.MediaColumns.MIME_TYPE, mime)
            if (Build.VERSION.SDK_INT >= 29) put(MediaStore.MediaColumns.RELATIVE_PATH, "$dir/Cartos")
        }
        val uri = act.contentResolver.insert(coll, values) ?: error("sin uri")
        act.contentResolver.openOutputStream(uri)!!.use { it.write(bytes) }
        act.runOnUiThread { Toast.makeText(act, "Guardado en $dir/Cartos", Toast.LENGTH_SHORT).show() }
        true
    } catch (e: Exception) {
        act.runOnUiThread { Toast.makeText(act, "No se pudo guardar", Toast.LENGTH_SHORT).show() }
        false
    }

    // Abre el menú de compartir de Android con el archivo (base64).
    @JavascriptInterface
    fun shareFile(b64: String, name: String, mime: String): Boolean = try {
        val dir = File(act.cacheDir, "compartir").apply { mkdirs() }
        val f = File(dir, name).apply { writeBytes(Base64.decode(b64, Base64.DEFAULT)) }
        val uri = FileProvider.getUriForFile(act, "es.cartos.app.files", f)
        val send = Intent(Intent.ACTION_SEND).apply {
            type = mime
            putExtra(Intent.EXTRA_STREAM, uri)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        act.runOnUiThread { act.startActivity(Intent.createChooser(send, "Compartir")) }
        true
    } catch (e: Exception) { false }
}
