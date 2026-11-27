package es.quiensoy.app

import android.content.Context
import android.content.pm.ActivityInfo
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.media.AudioManager
import android.media.ToneGenerator
import android.os.Build
import android.os.Bundle
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.view.WindowManager
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.*
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        setContent {
            val dark = isSystemInDarkTheme()
            MaterialTheme(colorScheme = if (dark) darkColorScheme(primary = Color(0xFFFFB300)) else lightColorScheme(primary = Color(0xFFE65100))) {
                Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) { App() }
            }
    }
}

data class Result(val word: String, val correct: Boolean)

sealed interface Screen {
    data object Home : Screen
    data class Ready(val deck: Deck) : Screen
    data class Play(val deck: Deck) : Screen
    data class Summary(val deck: Deck, val results: List<Result>) : Screen
}

@Composable
fun App() {
    var screen by remember { mutableStateOf<Screen>(Screen.Home) }
    var seconds by remember { mutableIntStateOf(60) }
    val ctx = LocalContext.current
    val prefs = remember { ctx.getSharedPreferences("usadas", Context.MODE_PRIVATE) }
    var used by remember { mutableStateOf(prefs.getStringSet("w", emptySet())!!.toSet()) }
    fun markUsed(word: String) { used = used + word; prefs.edit().putStringSet("w", used).apply() }
    fun resetUsed() { used = emptySet(); prefs.edit().remove("w").apply() }
    BackHandler(screen != Screen.Home) { screen = Screen.Home }
    val activity = LocalContext.current as ComponentActivity
    val landscape = screen is Screen.Ready || screen is Screen.Play
    LaunchedEffect(landscape) {
        activity.requestedOrientation = if (landscape) ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE else ActivityInfo.SCREEN_ORIENTATION_PORTRAIT
    }
    when (val s = screen) {
        Screen.Home -> HomeScreen(seconds, { seconds = it }, used, ::resetUsed) { screen = Screen.Ready(it) }
        is Screen.Ready -> ReadyScreen(s.deck) { screen = Screen.Play(s.deck) }
        is Screen.Play -> GameScreen(s.deck.words.filterNot { it in used }, s.deck.color, seconds, ::markUsed) { screen = Screen.Summary(s.deck, it) }
        is Screen.Summary -> SummaryScreen(s.deck, s.results, onReplay = { screen = Screen.Ready(s.deck) }, onHome = { screen = Screen.Home })
    }
}

@Composable
fun HomeScreen(seconds: Int, onSeconds: (Int) -> Unit, used: Set<String>, onReset: () -> Unit, onPick: (Deck) -> Unit) {
    var settings by remember { mutableStateOf(false) }
    if (settings) AlertDialog(
        onDismissRequest = { settings = false },
        title = { Text("Ajustes") },
        text = { Text("Las palabras que ya han salido no se repiten. Llevas ${used.size} usadas.\n\n¿Restablecer todas las palabras?") },
        confirmButton = { TextButton(onClick = { onReset(); settings = false }) { Text("Restablecer") } },
        dismissButton = { TextButton(onClick = { settings = false }) { Text("Cerrar") } }
    )
    Column(Modifier.fillMaxSize().statusBarsPadding().padding(horizontal = 16.dp, vertical = 8.dp)) {
        Text("¿Quién soy?", fontSize = 34.sp, fontWeight = FontWeight.Black, color = MaterialTheme.colorScheme.primary)
        Row(verticalAlignment = Alignment.CenterVertically) {
            listOf(30, 60, 90, 120).forEach { t ->
                FilterChip(selected = seconds == t, onClick = { onSeconds(t) }, label = { Text("${t}s") }, modifier = Modifier.padding(end = 4.dp))
            }
            Spacer(Modifier.weight(1f))
            TextButton(onClick = { settings = true }) { Text("⚙ Ajustes") }
        }
        Text("Elige una categoría", fontSize = 14.sp, color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.6f))
        Spacer(Modifier.height(8.dp))
        LazyVerticalGrid(columns = GridCells.Fixed(2), horizontalArrangement = Arrangement.spacedBy(12.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            items(DECKS) { deck ->
                val left = deck.words.count { it !in used }
                DeckCard(deck, left) { if (left > 0) onPick(deck) }
            }
        }
    }
}

@Composable
fun DeckCard(deck: Deck, left: Int, onClick: () -> Unit) {
    var pressed by remember { mutableStateOf(false) }
    val scale by animateFloatAsState(if (pressed) 0.94f else 1f, label = "s")
    Box(
        Modifier.scale(scale).height(120.dp).clip(RoundedCornerShape(20.dp))
            .background(Brush.linearGradient(listOf(deck.color, deck.color.copy(alpha = 0.65f))))
            .clickable { pressed = true; onClick() }
            .padding(14.dp)
    ) {
        Text(deck.emoji, fontSize = 36.sp, modifier = Modifier.align(Alignment.TopStart))
        Column(Modifier.align(Alignment.BottomStart)) {
            Text(deck.name, color = Color.White, fontWeight = FontWeight.Bold, fontSize = 17.sp)
            Text(if (left == 0) "Agotado · restablece en Ajustes" else "$left de ${deck.words.size} sin usar", color = Color.White.copy(alpha = 0.8f), fontSize = 12.sp)
        }
    }
}

@Composable
fun ReadyScreen(deck: Deck, onGo: () -> Unit) {
    var count by remember { mutableIntStateOf(3) }
    LaunchedEffect(Unit) {
        while (count > 0) { delay(1000); count-- }
        onGo()
    }
    Box(Modifier.fillMaxSize().background(deck.color), contentAlignment = Alignment.Center) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text("Ponte el móvil en la frente", color = Color.White, fontSize = 26.sp, fontWeight = FontWeight.Bold)
            AnimatedContent(count, transitionSpec = { scaleIn() + fadeIn() togetherWith fadeOut() }, label = "c") {
                Text("$it", color = Color.White, fontSize = 110.sp, fontWeight = FontWeight.Black)
            }
            Text("Abajo = ✔ Acierto   ·   Arriba = ✖ Pasar", color = Color.White.copy(alpha = 0.85f), fontSize = 16.sp)
        }
    }
}

private enum class Flash { NONE, OK, PASS }

@Composable
fun GameScreen(words: List<String>, color: Color, totalSeconds: Int, onUsed: (String) -> Unit, onFinish: (List<Result>) -> Unit) {
    val ctx = LocalContext.current
    val queue = remember { words.shuffled().toMutableList() }
    var current by remember { mutableStateOf(queue.removeAt(0)) }
    val results = remember { mutableStateListOf<Result>() }
    var left by remember { mutableIntStateOf(totalSeconds) }
    var flash by remember { mutableStateOf(Flash.NONE) }
    val tone = remember { ToneGenerator(AudioManager.STREAM_MUSIC, 90) }
    DisposableEffect(Unit) { onDispose { tone.release() } }

    fun answer(ok: Boolean) {
        if (flash != Flash.NONE || left <= 0) return
        results += Result(current, ok)
        onUsed(current)
        flash = if (ok) Flash.OK else Flash.PASS
        tone.startTone(if (ok) ToneGenerator.TONE_PROP_ACK else ToneGenerator.TONE_SUP_ERROR, 250)
        vibrate(ctx, if (ok) 60 else 200)
    }

    LaunchedEffect(flash) {
        if (flash != Flash.NONE) {
            delay(700)
            if (queue.isEmpty()) { onFinish(results.toList()); return@LaunchedEffect }
            current = queue.removeAt(0)
            flash = Flash.NONE
        }
    }
    LaunchedEffect(Unit) {
        while (left > 0) {
            delay(1000)
            left--
            if (left in 1..10) { vibrate(ctx, 40); tone.startTone(ToneGenerator.TONE_PROP_BEEP, 80) }
        }
        if (flash == Flash.NONE) { results += Result(current, false); onUsed(current) }
        tone.startTone(ToneGenerator.TONE_CDMA_ALERT_CALL_GUARD, 600)
        vibrate(ctx, 500)
        delay(900)
        onFinish(results.toList())
    }
    TiltDetector { ok -> answer(ok) }

    val warn = left <= 10
    val pulse by rememberInfiniteTransition(label = "p").animateFloat(1f, if (warn) 1.08f else 1f, infiniteRepeatable(tween(500), RepeatMode.Reverse), label = "p")
    val bg by animateColorAsState(
        when (flash) { Flash.OK -> Color(0xFF2E7D32); Flash.PASS -> Color(0xFFC62828); Flash.NONE -> if (warn && left % 2 == 0) color.copy(alpha = 0.75f) else color },
        tween(200), label = "bg"
    )

    Box(Modifier.fillMaxSize().background(bg)) {
        Row(Modifier.fillMaxSize()) {
            Box(Modifier.weight(1f).fillMaxHeight().clickable { answer(false) })
            Box(Modifier.weight(1f).fillMaxHeight().clickable { answer(true) })
        }
        Box(Modifier.align(Alignment.TopEnd).padding(16.dp).size(76.dp).scale(pulse), contentAlignment = Alignment.Center) {
            CircularProgressIndicator(
                progress = { left / totalSeconds.toFloat() }, modifier = Modifier.fillMaxSize(),
                color = if (warn) Color(0xFFFFEB3B) else Color.White, trackColor = Color.White.copy(alpha = 0.25f),
                strokeWidth = 7.dp, strokeCap = StrokeCap.Round
            )
            Text("$left", color = Color.White, fontSize = 26.sp, fontWeight = FontWeight.Black)
        }
        Text("✔ ${results.count { it.correct }}", color = Color.White, fontSize = 20.sp, fontWeight = FontWeight.Bold, modifier = Modifier.align(Alignment.TopStart).padding(20.dp))
        AnimatedContent(flash to current, Modifier.align(Alignment.Center).padding(horizontal = 40.dp),
            transitionSpec = { (scaleIn(initialScale = 0.7f) + fadeIn()) togetherWith fadeOut() }, label = "w") { (f, word) ->
            Text(
                when (f) { Flash.OK -> "¡ACIERTO!"; Flash.PASS -> "PASO"; Flash.NONE -> word },
                color = Color.White, fontSize = if (f == Flash.NONE) 56.sp else 72.sp, fontWeight = FontWeight.Black,
                textAlign = TextAlign.Center, lineHeight = 60.sp
            )
        }
        Text(
"Inclina abajo = acierto · arriba = pasar  (o toca: izq. pasar · der. acierto)",
            color = Color.White.copy(alpha = 0.6f), fontSize = 12.sp, modifier = Modifier.align(Alignment.BottomCenter).padding(10.dp)
        )
    }
}

@Composable
fun TiltDetector(onTilt: (Boolean) -> Unit) {
    val ctx = LocalContext.current
    val cb by rememberUpdatedState(onTilt)
    DisposableEffect(Unit) {
        val sm = ctx.getSystemService(Context.SENSOR_SERVICE) as SensorManager
        val sensor = sm.getDefaultSensor(Sensor.TYPE_GRAVITY) ?: sm.getDefaultSensor(Sensor.TYPE_ACCELEROMETER)
        var armed = false
        val listener = object : SensorEventListener {
            override fun onSensorChanged(e: SensorEvent) {
                val z = e.values[2]
                if (!armed) { if (kotlin.math.abs(z) < 4f) armed = true; return }
                if (z < -7f) { armed = false; cb(true) }
                else if (z > 7f) { armed = false; cb(false) }
            }
            override fun onAccuracyChanged(s: Sensor?, a: Int) {}
        }
        sm.registerListener(listener, sensor, SensorManager.SENSOR_DELAY_GAME)
        onDispose { sm.unregisterListener(listener) }
    }
}

fun vibrate(ctx: Context, ms: Long) {
    val v = if (Build.VERSION.SDK_INT >= 31) (ctx.getSystemService(VibratorManager::class.java)).defaultVibrator
    else @Suppress("DEPRECATION") ctx.getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
    if (Build.VERSION.SDK_INT >= 26) v.vibrate(VibrationEffect.createOneShot(ms, VibrationEffect.DEFAULT_AMPLITUDE))
    else @Suppress("DEPRECATION") v.vibrate(ms)
}

@Composable
fun SummaryScreen(deck: Deck, results: List<Result>, onReplay: () -> Unit, onHome: () -> Unit) {
    val ok = results.count { it.correct }
    LazyColumn(
        Modifier.fillMaxSize().statusBarsPadding().navigationBarsPadding(),
        contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)
    ) {
            item {
                Column(Modifier.fillMaxWidth().padding(bottom = 10.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                    Text("${deck.emoji} ${deck.name}", fontSize = 18.sp)
                    Text("$ok", fontSize = 96.sp, fontWeight = FontWeight.Black, color = MaterialTheme.colorScheme.primary)
                    Text(if (ok == 1) "acierto" else "aciertos", fontSize = 20.sp)
                    Text("${results.size - ok} pasadas", fontSize = 14.sp, color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.6f))
                    Spacer(Modifier.height(16.dp))
                    Row {
                        Button(onClick = onReplay) { Text("Otra ronda") }
                        Spacer(Modifier.width(8.dp))
                        OutlinedButton(onClick = onHome) { Text("Categorías") }
                    }
                }
            }
            items(results) { r ->
                Row(
                    Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp))
                        .background(if (r.correct) Color(0xFF2E7D32).copy(alpha = 0.2f) else Color(0xFFC62828).copy(alpha = 0.2f))
                        .padding(horizontal = 14.dp, vertical = 10.dp)
                ) {
                    Text(if (r.correct) "✔" else "✖", color = if (r.correct) Color(0xFF43A047) else Color(0xFFE53935), fontWeight = FontWeight.Bold)
                    Spacer(Modifier.width(10.dp))
                    Text(r.word, fontSize = 16.sp)
                }
            }
    }
}
}
