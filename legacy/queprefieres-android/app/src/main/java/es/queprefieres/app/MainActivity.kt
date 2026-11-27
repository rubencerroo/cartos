package es.queprefieres.app

import android.content.Context
import android.os.Build
import android.os.Bundle
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.itemsIndexed
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import org.json.JSONArray

data class Deck(val name: String, val emoji: String, val color: Color, val q: List<Pair<String, String>>)
data class Q(val a: String, val b: String, val d: Deck)
data class Pick(val q: Q, val w: Int)

private val RED = Color(0xFFE53935)
private val BLUE = Color(0xFF1E88E5)

fun loadDecks(ctx: Context): List<Deck> {
    val arr = JSONArray(ctx.assets.open("questions.json").bufferedReader().readText())
    return (0 until arr.length()).map { i ->
        val o = arr.getJSONObject(i)
        val qs = o.getJSONArray("q")
        Deck(o.getString("name"), o.getString("emoji"), Color(android.graphics.Color.parseColor(o.getString("color"))),
            (0 until qs.length()).map { qs.getString(it).split("|").let { p -> p[0] to p[1] } })
    }
}

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val decks = loadDecks(this)
        setContent {
            val dark = isSystemInDarkTheme()
            MaterialTheme(colorScheme = if (dark) darkColorScheme(primary = Color(0xFFB39DDB)) else lightColorScheme(primary = Color(0xFF5E35B1))) {
                Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) { App(decks) }
            }
        }
    }
}

fun vibrate(ctx: Context, ms: Long) {
    val v = if (Build.VERSION.SDK_INT >= 31) (ctx.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as VibratorManager).defaultVibrator
    else @Suppress("DEPRECATION") (ctx.getSystemService(Context.VIBRATOR_SERVICE) as Vibrator)
    if (Build.VERSION.SDK_INT >= 26) v.vibrate(VibrationEffect.createOneShot(ms, VibrationEffect.DEFAULT_AMPLITUDE))
}

@Composable
fun App(decks: List<Deck>) {
    val ctx = LocalContext.current
    val prefs = remember { ctx.getSharedPreferences("qp", Context.MODE_PRIVATE) }
    var sel by remember {
        mutableStateOf(prefs.getString("sel", null)?.split(",")?.mapNotNull { it.toIntOrNull() }?.toSet() ?: decks.indices.toSet())
    }
    fun setSel(s: Set<Int>) { sel = s; prefs.edit().putString("sel", s.joinToString(",")).apply() }
    var screen by remember { mutableStateOf("home") }
    var queue by remember { mutableStateOf(listOf<Q>()) }
    val picks = remember { mutableStateListOf<Pick>() }

    when (screen) {
        "home" -> Home(decks, sel, ::setSel) {
            queue = sel.flatMap { i -> decks[i].q.map { Q(it.first, it.second, decks[i]) } }.shuffled()
            picks.clear(); screen = "game"
        }
        "game" -> Game(queue, onPick = { picks.add(it); vibrate(ctx, 30) }, onEnd = { screen = if (picks.isEmpty()) "home" else "end" })
        "end" -> End(picks) { screen = "home" }
    }
}

@Composable
fun Home(decks: List<Deck>, sel: Set<Int>, setSel: (Set<Int>) -> Unit, onPlay: () -> Unit) {
    Box(Modifier.fillMaxSize().systemBarsPadding()) {
        Column(Modifier.padding(horizontal = 16.dp)) {
            Text("¿Qué prefieres?", fontSize = 32.sp, fontWeight = FontWeight.Black, color = MaterialTheme.colorScheme.primary, modifier = Modifier.padding(top = 12.dp))
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text("${sel.size} temas · ${sel.sumOf { decks[it].q.size }} preguntas", fontSize = 14.sp, color = Color.Gray, modifier = Modifier.weight(1f))
                TextButton({ setSel(decks.indices.toSet()) }) { Text("Todos") }
                TextButton({ setSel(emptySet()) }) { Text("Ninguno") }
            }
            LazyVerticalGrid(GridCells.Adaptive(150.dp), horizontalArrangement = Arrangement.spacedBy(12.dp), verticalArrangement = Arrangement.spacedBy(12.dp),
                contentPadding = PaddingValues(bottom = 96.dp)) {
                itemsIndexed(decks) { i, d ->
                    val on = i in sel
                    Box(Modifier.height(110.dp).clip(RoundedCornerShape(20.dp)).background(d.color).alpha(if (on) 1f else 0.35f)
                        .clickable { setSel(if (on) sel - i else sel + i) }.padding(14.dp)) {
                        Text(d.emoji, fontSize = 30.sp)
                        if (on) Text("✓", color = Color.White, fontSize = 18.sp, modifier = Modifier.align(Alignment.TopEnd))
                        Column(Modifier.align(Alignment.BottomStart)) {
                            Text(d.name, color = Color.White, fontWeight = FontWeight.Bold, fontSize = 16.sp)
                            Text("${d.q.size} preguntas", color = Color.White.copy(alpha = .85f), fontSize = 12.sp)
                        }
                    }
                }
            }
        }
        Button(onPlay, enabled = sel.isNotEmpty(), shape = RoundedCornerShape(18.dp),
            modifier = Modifier.align(Alignment.BottomCenter).fillMaxWidth().padding(16.dp).height(58.dp)) {
            Text("Jugar", fontSize = 19.sp, fontWeight = FontWeight.ExtraBold)
        }
    }
}

@Composable
fun Game(queue: List<Q>, onPick: (Pick) -> Unit, onEnd: () -> Unit) {
    var idx by remember { mutableIntStateOf(0) }
    var chosen by remember { mutableStateOf<Int?>(null) }
    BackHandler { onEnd() }
    if (idx >= queue.size) { LaunchedEffect(Unit) { onEnd() }; return }
    val q = queue[idx]
    fun next() { chosen = null; idx++ }
    fun tap(w: Int) { if (chosen != null) next() else { chosen = w; onPick(Pick(q, w)) } }
    val wa by animateFloatAsState(if (chosen == 0) 1.7f else 1f, label = "a")
    val wb by animateFloatAsState(if (chosen == 1) 1.7f else 1f, label = "b")

    Box(Modifier.fillMaxSize()) {
        Column(Modifier.fillMaxSize()) {
            Half(q.a, RED, wa, chosen == 1, Modifier.statusBarsPadding()) { tap(0) }
            Half(q.b, BLUE, wb, chosen == 0, Modifier.navigationBarsPadding()) { tap(1) }
        }
        Box(Modifier.align(Alignment.Center).size(66.dp).clip(CircleShape).background(Color.White), contentAlignment = Alignment.Center) {
            Text("O", color = Color.Black, fontWeight = FontWeight.Black, fontSize = 22.sp)
        }
        Row(Modifier.fillMaxWidth().statusBarsPadding().padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
            Pill("✕") { onEnd() }
            Spacer(Modifier.width(8.dp))
            Pill("${q.d.emoji} ${q.d.name}")
            Spacer(Modifier.weight(1f))
            Pill("${idx + 1}/${queue.size}")
        }
        Row(Modifier.align(Alignment.BottomCenter).fillMaxWidth().navigationBarsPadding().padding(12.dp)) {
            if (chosen == null) Pill("Saltar ⏭") { next() } else { Spacer(Modifier.weight(1f)); Pill("Siguiente ➜") { next() } }
        }
    }
}

@Composable
fun ColumnScope.Half(text: String, color: Color, w: Float, lose: Boolean, mod: Modifier, onClick: () -> Unit) {
    Box(Modifier.weight(w).fillMaxWidth().background(if (lose) color.copy(alpha = .45f) else color).clickable(onClick = onClick).then(mod).padding(28.dp),
        contentAlignment = Alignment.Center) {
        Text(text, color = Color.White, fontSize = 30.sp, fontWeight = FontWeight.ExtraBold, textAlign = TextAlign.Center, lineHeight = 34.sp)
    }
}

@Composable
fun Pill(text: String, onClick: (() -> Unit)? = null) {
    Text(text, color = Color.White, fontWeight = FontWeight.Bold, fontSize = 14.sp,
        modifier = Modifier.clip(RoundedCornerShape(12.dp)).background(Color.Black.copy(alpha = .25f))
            .then(if (onClick != null) Modifier.clickable(onClick = onClick) else Modifier).padding(horizontal = 12.dp, vertical = 8.dp))
}

@Composable
fun End(picks: List<Pick>, onBack: () -> Unit) {
    BackHandler { onBack() }
    val a = picks.count { it.w == 0 }
    Box(Modifier.fillMaxSize().systemBarsPadding()) {
        Column(Modifier.padding(horizontal = 16.dp)) {
            Text("Tus elecciones", fontSize = 32.sp, fontWeight = FontWeight.Black, color = MaterialTheme.colorScheme.primary, modifier = Modifier.padding(top = 12.dp))
            Row(Modifier.padding(vertical = 10.dp), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                Stat("$a", "de arriba", RED); Stat("${picks.size - a}", "de abajo", BLUE)
            }
            LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp), contentPadding = PaddingValues(bottom = 96.dp)) {
                items(picks) { p ->
                    val (win, lose) = if (p.w == 0) p.q.a to p.q.b else p.q.b to p.q.a
                    Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).background(Color.Gray.copy(alpha = .12f)).padding(12.dp)) {
                        Text("${p.q.d.emoji} $win", fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.primary)
                        Text("antes que $lose", fontSize = 13.sp, color = Color.Gray)
                    }
                }
            }
        }
        Button(onBack, shape = RoundedCornerShape(18.dp), modifier = Modifier.align(Alignment.BottomCenter).fillMaxWidth().padding(16.dp).height(58.dp)) {
            Text("Volver al menú", fontSize = 19.sp, fontWeight = FontWeight.ExtraBold)
        }
    }
}

@Composable
fun RowScope.Stat(n: String, label: String, c: Color) {
    Column(Modifier.weight(1f).clip(RoundedCornerShape(14.dp)).background(c).padding(12.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        Text(n, color = Color.White, fontWeight = FontWeight.ExtraBold, fontSize = 22.sp)
        Text(label, color = Color.White.copy(alpha = .85f), fontSize = 12.sp)
    }
}
