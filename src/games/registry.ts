import { formatSeconds } from "../lib/format";
import { tx } from "../lib/i18n";
import { readJSON, readNumber } from "../lib/storage";
import { GROWN_KEY, STAGES, stageIndex } from "./leave-it-alone/stages";
import type { Accent, Game } from "./types";

/**
 * ADD NEW GAMES HERE.
 *
 * 1. Create src/games/<slug>/index.tsx with a default-exported React component.
 * 2. Add an entry below with `component: () => import("./<slug>")`.
 * 3. Draw it an illustration in src/components/Art.tsx and set `art`.
 * 4. Text is written as [English, Turkish] pairs.
 *
 * Entries without `component` are listed under "On the way".
 */
type Pair = [en: string, tr: string];
type Entry = {
  slug: string;
  title: Pair;
  description: Pair;
  howTo?: [en: string[], tr: string[]];
  length?: Pair;
  art: string;
  accent: Accent;
  tags: (keyof typeof TAGS)[];
  component?: Game["component"];
  record?: Game["record"];
};

const TAGS = {
  willpower: ["willpower", "irade"],
  physics: ["physics", "fizik"],
  patience: ["patience", "sabır"],
  perception: ["perception", "algı"],
  story: ["story", "hikâye"],
  attention: ["attention", "dikkat"],
  luck: ["luck", "şans"],
  puzzle: ["puzzle", "bulmaca"],
  rhythm: ["rhythm", "ritim"],
  skill: ["skill", "beceri"],
  hearing: ["hearing", "kulak"],
  calm: ["calm", "sakin"],
  reflex: ["reflex", "refleks"],
  strategy: ["strategy", "strateji"],
  memory: ["memory", "hafıza"],
} satisfies Record<string, Pair>;

const pick = (p: Pair) => tx(p[0], p[1]);
/** A saved number shown as a record, or null if there isn't one yet. */
const num = (key: string, show: (b: number) => string) => { const b = readJSON<number | null>(key, null); return b === null ? null : show(b); };
/** "irade" -> "İrade" (Turkish-aware) */
const cap = (s: string) => s.charAt(0).toLocaleUpperCase(tx("en", "tr")) + s.slice(1);

/** Turns a bilingual entry into a Game whose text follows the current language. */
function make(e: Entry): Game {
  return {
    slug: e.slug,
    art: e.art,
    accent: e.accent,
    component: e.component,
    record: e.record,
    get title() { return pick(e.title); },
    get description() { return pick(e.description); },
    get howTo() { return e.howTo ? tx(e.howTo[0], e.howTo[1]) : undefined; },
    get length() { return e.length ? pick(e.length) : undefined; },
    get tags() { return e.tags.map((t) => cap(pick(TAGS[t] as Pair))); },
  };
}

const playable: Entry[] = [
  {
    slug: "dont-let-go",
    accent: "neutral",
    title: ["Don't Let Go", "Bırakma"],
    description: ["Hold the button down. The page will try to talk you out of it.", "Tuşa basılı tut. Sayfa seni vazgeçirmeye çalışacak."],
    length: ["As long as you like", "İstediğin kadar"],
    howTo: [
      ["Press and hold the button (mouse, finger or space bar).", "Ignore everything the page says to you.", "Let go whenever you give in."],
      ["Tuşa bas ve basılı tut (fare, parmak ya da boşluk tuşu).", "Sayfanın sana söylediği hiçbir şeyi dinleme.", "Pes ettiğinde bırak."],
    ],
    record: () => { const b = readNumber("dont-let-go:best"); return b > 0 ? `${tx("Best", "Rekor")} ${formatSeconds(b)}` : null; },
    art: "hold",
    tags: ["willpower"],
    component: () => import("./dont-let-go"),
  },
  {
    slug: "make-a-moon",
    accent: "blue",
    title: ["Make a Moon", "Ay Yap"],
    description: ["Throw moons at a planet and see how many you can keep in orbit.", "Bir gezegene ay fırlat, kaç tanesini yörüngede tutabileceğini gör."],
    length: ["2 min", "2 dk"],
    howTo: [
      ["Press somewhere in space and pull back, like a slingshot.", "Let go to launch. The dotted line shows where it will go.", "Keep as many moons orbiting at once as you can."],
      ["Uzayda bir yere bas ve sapan gibi geri çek.", "Fırlatmak için bırak. Noktalı çizgi nereye gideceğini gösterir.", "Aynı anda olabildiğince çok ayı yörüngede tut."],
    ],
    record: () => { const b = readNumber("make-a-moon:best"); return b > 0 ? tx(`Best ${b} in orbit`, `Rekor: ${b} ay yörüngede`) : null; },
    art: "orbit",
    tags: ["physics"],
    component: () => import("./make-a-moon"),
  },
  {
    slug: "leave-it-alone",
    accent: "green",
    title: ["Leave It Alone", "Dokunma"],
    description: ["A plant that only grows while you don't touch anything.", "Sadece hiçbir şeye dokunmadığında büyüyen bir bitki."],
    length: ["12 min, spread out", "12 dk, parça parça"],
    howTo: [
      ["Keep this tab open.", "Don't move your pointer over the plant, click, type or scroll.", "It grows a little for every second of stillness, and remembers."],
      ["Bu sekmeyi açık tut.", "İmleci bitkinin üstünde gezdirme, tıklama, yazma, kaydırma.", "Her hareketsiz saniyede biraz büyür ve bunu hatırlar."],
    ],
    record: () => { const g = readNumber(GROWN_KEY); return g > 0 ? `${STAGES()[stageIndex(g)][1]} (${stageIndex(g) + 1}/${STAGES().length})` : null; },
    art: "sprout",
    tags: ["patience"],
    component: () => import("./leave-it-alone"),
  },
  {
    slug: "ballpark",
    accent: "coral",
    title: ["Ballpark", "Göz Kararı"],
    description: ["Guess how many dots flashed up. At the end you find out if you guess high or low.", "Bir anlığına beliren noktaların sayısını tahmin et. Sonunda fazla mı az mı tahmin ettiğini öğren."],
    length: ["2 min", "2 dk"],
    howTo: [
      ["Dots appear for just over a second. Don't count, just look.", "Type how many you think there were.", "After eight rounds, see whether you guess high or low."],
      ["Noktalar bir saniyeden biraz uzun görünür. Sayma, sadece bak.", "Kaç tane olduğunu düşünüyorsan yaz.", "Sekiz turun sonunda fazla mı az mı tahmin ettiğini gör."],
    ],
    record: () => { const e = readJSON<number | null>("ballpark:best-error", null); return e !== null ? tx(`Best: within ${Math.round(e * 100)}%`, `Rekor: %${Math.round(e * 100)} içinde`) : null; },
    art: "dots",
    tags: ["perception"],
    component: () => import("./ballpark"),
  },
  {
    slug: "elevator",
    accent: "rose",
    title: ["Elevator", "Asansör"],
    description: ["Ride up twelve floors with a stranger holding a huge plant. Try not to make it weird.", "Kocaman bir bitki tutan bir yabancıyla on iki kat çık. Ortamı garipleştirmemeye çalış."],
    length: ["1 min", "1 dk"],
    howTo: [
      ["Ride from floor 1 to floor 12.", "When the stranger talks, pick what to say. Wait too long and you say nothing.", "Every choice moves the awkwardness. There are five endings."],
      ["1. kattan 12. kata çık.", "Yabancı konuşunca ne diyeceğini seç. Çok beklersen hiçbir şey demezsin.", "Her seçim garipliği değiştirir. Beş farklı son var."],
    ],
    record: () => { const f = readJSON<string[]>("elevator:endings", []); return f.length ? tx(`${f.length} of 5 endings`, `5 sondan ${f.length} tanesi`) : null; },
    art: "elevator",
    tags: ["story"],
    component: () => import("./elevator"),
  },
  {
    slug: "internal-clock",
    accent: "violet",
    title: ["Internal Clock", "İç Saat"],
    description: ["Stop a timer you can't see at exactly the right second. How long is your inner minute?", "Göremediğin bir sayacı tam doğru saniyede durdur. Senin içindeki bir dakika ne kadar?"],
    length: ["1 min", "1 dk"],
    howTo: [
      ["You get a random target, 5 to 15 seconds.", "The clock starts on “Go!”. There's no clock on screen.", "Press Stop (or Space) when you think the time is up."],
      ["5 ile 15 saniye arasında rastgele bir hedef alırsın.", "Saat “Başla!” deyince çalışır. Ekranda saat yok.", "Sürenin dolduğunu düşündüğünde Durdur'a (ya da boşluğa) bas."],
    ],
    record: () => {
      const h = readJSON<{ target: number; got: number }[]>("internal-clock:history", []);
      if (!h.length) return null;
      const e = (Math.min(...h.map((a) => Math.abs(a.got - a.target) / a.target)) * 100).toFixed(1);
      return tx(`Best: off by ${e}%`, `Rekor: %${e} sapma`);
    },
    art: "clock",
    tags: ["perception"],
    component: () => import("./internal-clock"),
  },
  {
    slug: "paper-plane-lab",
    accent: "sky",
    title: ["Paper Plane Lab", "Kâğıt Uçak Atölyesi"],
    description: ["Change the wings and the nose weight, throw it, and see how far it goes.", "Kanatları ve burun ağırlığını değiştir, fırlat, ne kadar uzağa gittiğini gör."],
    length: ["2 min", "2 dk"],
    howTo: [
      ["Set the wing size, nose weight and throw angle.", "Hold the throw button; let go when the power meter is high.", "Light noses stall, heavy ones dive. Find the sweet spot."],
      ["Kanat boyunu, burun ağırlığını ve atış açısını ayarla.", "Atış tuşuna basılı tut; güç göstergesi yüksekken bırak.", "Hafif burun tutunamaz, ağır burun çakılır. Doğru ayarı bul."],
    ],
    record: () => { const b = readNumber("paper-plane-lab:best"); return b > 0 ? `${tx("Best", "Rekor")} ${b.toFixed(1)} m` : null; },
    art: "plane",
    tags: ["physics"],
    component: () => import("./paper-plane-lab"),
  },
  {
    slug: "pixel-hunt",
    accent: "amber",
    title: ["Pixel Hunt", "Piksel Avı"],
    description: ["One tile is a slightly different colour. Find it, ten times, faster each time.", "Karelerden biri biraz farklı renkte. On kez bul, her seferinde daha hızlı."],
    length: ["1 min", "1 dk"],
    howTo: [
      ["One tile is a slightly different colour. Click it.", "Each round has more tiles and a subtler difference.", "Wrong clicks add 3 seconds. Lowest total time wins."],
      ["Karelerden biri biraz farklı renkte. Ona tıkla.", "Her turda daha çok kare ve daha ince bir fark var.", "Yanlış tıklama 3 saniye ekler. En kısa toplam süre kazanır."],
    ],
    record: () => { const b = readJSON<number | null>("pixel-hunt:best", null); return b !== null ? `${tx("Best", "Rekor")} ${b.toFixed(1)}${tx("s", " sn")}` : null; },
    art: "pixel",
    tags: ["attention"],
    component: () => import("./pixel-hunt"),
  },
  {
    slug: "raindrop-race",
    accent: "teal",
    title: ["Raindrop Race", "Damla Yarışı"],
    description: ["Pick a raindrop, then help it down the window with three well-timed taps on the glass.", "Bir yağmur damlası seç, sonra cama zamanında üç kez tıklayarak onu aşağı yolla."],
    length: ["30 sec", "30 sn"],
    howTo: [
      ["Pick one of the five raindrops.", "You get 3 taps on the glass: a tap frees and pushes every drop near it.", "Tap near yours when it stalls, away from rivals. First to the bottom wins."],
      ["Beş damladan birini seç.", "Camı 3 kez tıklatabilirsin: tıklama yakınındaki her damlayı kurtarır ve iter.", "Damlan takılınca yakınına, rakiplerden uzağa tıkla. Aşağıya ilk varan kazanır."],
    ],
    record: () => { const s = readJSON<{ races: number; wins: number }>("raindrop-race:stats", { races: 0, wins: 0 }); return s.races ? tx(`${s.wins} wins in ${s.races}`, `${s.races} yarışta ${s.wins} galibiyet`) : null; },
    art: "rain",
    tags: ["luck"],
    component: () => import("./raindrop-race"),
  },
  {
    slug: "straight-line",
    accent: "neutral",
    title: ["Straight Line", "Dümdüz"],
    description: ["Draw a straight line freehand. A ruler will judge you.", "Elinle dümdüz bir çizgi çiz. Bir cetvel seni yargılayacak."],
    length: ["1 min", "1 dk"],
    howTo: [
      ["Press on dot A and draw to dot B.", "Eight lines; each is scored for straightness.", "Your score is the average."],
      ["A noktasına bas ve B noktasına kadar çiz.", "Sekiz çizgi; her biri düzlüğüne göre puanlanır.", "Puanın ortalamadır."],
    ],
    record: () => num("straight-line:best", (b) => tx(`Best ${b}%`, `Rekor %${b}`)),
    art: "line",
    tags: ["perception"],
    component: () => import("./straight-line"),
  },
  {
    slug: "stack-it",
    accent: "amber",
    title: ["Stack It", "Üst Üste"],
    description: ["Drop each block onto the tower. Whatever hangs over the edge breaks off.", "Her bloğu kulenin üstüne bırak. Kenardan taşan kısım kopar."],
    length: ["1 min", "1 dk"],
    howTo: [
      ["Blocks slide in from the side. Tap or press Space to drop.", "Overhang breaks off, so the tower gets narrower.", "Three perfect drops in a row make it grow back."],
      ["Bloklar yandan kayarak gelir. Bırakmak için dokun ya da boşluğa bas.", "Taşan kısım kopar, kule daralır.", "Üst üste üç kusursuz bırakış onu geri büyütür."],
    ],
    record: () => num("stack-it:best", (b) => tx(`Best ${b} high`, `Rekor ${b} blok`)),
    art: "stack",
    tags: ["skill"],
    component: () => import("./stack-it"),
  },
  {
    slug: "echo",
    accent: "violet",
    title: ["Echo", "Yankı"],
    description: ["Hear a rhythm, tap it back. It gets one beat longer every time you get it right.", "Bir ritim duy, aynısını vur. Her doğru denemede bir vuruş uzar."],
    length: ["2 min", "2 dk"],
    howTo: [
      ["Listen to the rhythm (it plays sound even if effects are off).", "Tap it back with the same gaps, on the pad or with Space.", "Three misses and it's over."],
      ["Ritmi dinle (efektler kapalı olsa da ses çalar).", "Aynı aralıklarla pede ya da boşluk tuşuna vur.", "Üç hatada oyun biter."],
    ],
    record: () => num("echo:best", (b) => tx(`Best ${b} rhythms`, `Rekor ${b} ritim`)),
    art: "beat",
    tags: ["rhythm"],
    component: () => import("./echo"),
  },
  {
    slug: "balance",
    accent: "coral",
    title: ["Balance", "Denge"],
    description: ["Keep a broom balanced on your pointer. Easy for about three seconds.", "İmlecinin ucunda bir süpürgeyi dengede tut. İlk üç saniye kolay."],
    length: ["1 min", "1 dk"],
    howTo: [
      ["Move your pointer to start; the broom stands on it.", "Move under it to keep it upright. Small, early moves work best.", "After eight seconds, the wind starts."],
      ["Başlamak için imleci getir; süpürge onun üstünde durur.", "Dik tutmak için altına doğru hareket et. Küçük ve erken hareketler en iyisi.", "Sekiz saniyeden sonra rüzgâr başlar."],
    ],
    record: () => num("balance:best", (b) => tx(`Best ${formatSeconds(b)}`, `Rekor ${formatSeconds(b)}`)),
    art: "pole",
    tags: ["skill"],
    component: () => import("./balance"),
  },
  {
    slug: "mix-to-match",
    accent: "rose",
    title: ["Mix to Match", "Rengi Tuttur"],
    description: ["Mix five paints until you match the colour on the card.", "Karttaki rengi tutturana kadar beş boyayı karıştır."],
    length: ["2 min", "2 dk"],
    howTo: [
      ["Tap the paint pots to add drops.", "Press “That's it” when it looks right.", "Five cards. Fewer drops earn a small bonus."],
      ["Damla eklemek için boyalara dokun.", "Doğru görününce “Tamam”a bas.", "Beş kart. Daha az damla küçük bir bonus kazandırır."],
    ],
    record: () => num("mix-to-match:best", (b) => tx(`Best ${b}% match`, `Rekor %${b} eşleşme`)),
    art: "mix",
    tags: ["perception"],
    component: () => import("./mix-to-match"),
  },
  {
    slug: "ant-trail",
    accent: "green",
    title: ["Ant Trail", "Karınca Yolu"],
    description: ["Drop crumbs to lead a line of ants home without losing any.", "Kırıntı bırakarak karıncaları hiçbirini kaybetmeden yuvaya götür."],
    length: ["3 min", "3 dk"],
    howTo: [
      ["Click to drop crumbs. Ants follow them in order, then go home.", "Avoid puddles and spiders. Crumbs are limited.", "Five levels; count how many ants make it."],
      ["Kırıntı bırakmak için tıkla. Karıncalar onları sırayla izler, sonra yuvaya gider.", "Su birikintilerinden ve örümceklerden kaçın. Kırıntı sınırlı.", "Beş seviye; kaç karıncanın vardığını say."],
    ],
    record: () => num("ant-trail:best", (b) => tx(`Best ${b} ants home`, `Rekor ${b} karınca`)),
    art: "ants",
    tags: ["strategy"],
    component: () => import("./ant-trail"),
  },
  {
    slug: "shadow-match",
    accent: "sky",
    title: ["Shadow Match", "Gölge Oyunu"],
    description: ["Turn a strange object until its shadow matches the shape on the wall.", "Garip bir nesneyi çevir, gölgesi duvardaki şekle uysun."],
    length: ["3 min", "3 dk"],
    howTo: [
      ["Turn, tip and roll the object with the buttons or arrow keys.", "Its shadow appears on the wall.", "Match the dashed outline. Eight puzzles, against the clock."],
      ["Nesneyi düğmelerle ya da ok tuşlarıyla çevir, yatır, yuvarla.", "Gölgesi duvarda görünür.", "Kesikli çizgiyi eşle. Sekiz bulmaca, zamana karşı."],
    ],
    record: () => num("shadow-match:best", (b) => tx(`Best ${formatSeconds(b)}`, `Rekor ${formatSeconds(b)}`)),
    art: "shadow",
    tags: ["puzzle"],
    component: () => import("./shadow-match"),
  },
  {
    slug: "untangle",
    accent: "teal",
    title: ["Untangle", "Düğüm"],
    description: ["Drag the dots until no lines cross. Then it gets worse.", "Noktaları sürükle, hiçbir çizgi kesişmesin. Sonra iş zorlaşıyor."],
    length: ["3 min", "3 dk"],
    howTo: [
      ["Drag the dots around.", "Crossing lines are highlighted.", "Four knots, each bigger. Every one can be undone."],
      ["Noktaları sürükle.", "Kesişen çizgiler renkli görünür.", "Dört düğüm, her biri daha büyük. Hepsi çözülebilir."],
    ],
    record: () => num("untangle:best", (b) => tx(`Best ${formatSeconds(b)}`, `Rekor ${formatSeconds(b)}`)),
    art: "knot",
    tags: ["puzzle"],
    component: () => import("./untangle"),
  },
  {
    slug: "green-light",
    accent: "amber",
    title: ["Green Light", "Yeşil Işık"],
    description: ["Run one busy crossroads. Keep traffic moving and nobody crashing.", "Kalabalık bir kavşağı sen yönet. Trafik aksamasın, kimse çarpışmasın."],
    length: ["2 min", "2 dk"],
    howTo: [
      ["Tap a road (or H / V) to switch its light.", "Both green at once leads to crashes.", "Three crashes or a jammed road ends it."],
      ["Işığını değiştirmek için bir yola dokun (ya da H / V).", "İkisi birden yeşilse kaza olur.", "Üç kaza ya da tıkanan bir yol oyunu bitirir."],
    ],
    record: () => num("green-light:best", (b) => tx(`Best ${b} cars`, `Rekor ${b} araba`)),
    art: "traffic",
    tags: ["strategy"],
    component: () => import("./green-light"),
  },
  {
    slug: "low-to-high",
    accent: "violet",
    title: ["Low to High", "Pesten Tize"],
    description: ["Put the tones in order from lowest to highest. Then more, closer together.", "Sesleri pesten tize sırala. Sonra daha çok ve birbirine daha yakın."],
    length: ["2 min", "2 dk"],
    howTo: [
      ["Tap a card to hear it (sound plays even if effects are off).", "Tap two cards to swap them; lowest goes left.", "Three wrong orders and it's over."],
      ["Dinlemek için karta dokun (efektler kapalı olsa da ses çalar).", "Yer değiştirmek için iki karta dokun; en pes sola.", "Üç yanlış sıralamada oyun biter."],
    ],
    record: () => num("low-to-high:best", (b) => tx(`Best ${b} rounds`, `Rekor ${b} tur`)),
    art: "tones",
    tags: ["hearing"],
    component: () => import("./low-to-high"),
  },
  {
    slug: "bubble-wrap",
    accent: "blue",
    title: ["Bubble Wrap", "Patpat"],
    description: ["An endless sheet of bubble wrap. Pop fast for a combo; some bubbles fight back.", "Bitmeyen bir balonlu naylon. Hızlı patlat, kombo yap; bazı baloncuklar direnir."],
    length: ["45 sec", "45 sn"],
    howTo: [
      ["Tap or drag across bubbles to pop them.", "Quick pops build a combo, up to ×5. Thick ones need two taps.", "Leave the red ones. 45 seconds."],
      ["Patlatmak için baloncuklara dokun ya da üstlerinden sürükle.", "Hızlı patlatmak kombo yapar, en fazla ×5. Kalınlar iki dokunuş ister.", "Kırmızılara dokunma. 45 saniye."],
    ],
    record: () => num("bubble-wrap:best", (b) => tx(`Best ${b}`, `Rekor ${b}`)),
    art: "bubbles",
    tags: ["calm"],
    component: () => import("./bubble-wrap"),
  },
  {
    slug: "pour-the-tea",
    accent: "coral",
    title: ["Pour the Tea", "Çay Koy"],
    description: ["Fill each tulip glass to the line, and get the colour just right.", "İnce belli bardağı çizgiye kadar doldur, rengi tam tutsun."],
    length: ["2 min", "2 dk"],
    howTo: [
      ["Hold to pour tea, then let go.", "Hold again for hot water, up to the dashed line.", "Six glasses; each order wants a different strength."],
      ["Çay koymak için basılı tut, sonra bırak.", "Kesikli çizgiye kadar sıcak su için tekrar basılı tut.", "Altı bardak; her sipariş farklı demde."],
    ],
    record: () => num("pour-the-tea:best", (b) => tx(`Best ${b} a glass`, `Rekor bardak başı ${b}`)),
    art: "tea",
    tags: ["skill"],
    component: () => import("./pour-the-tea"),
  },
  {
    slug: "feed-the-gulls",
    accent: "sky",
    title: ["Feed the Gulls", "Martılar"],
    description: ["Toss simit off the back of a ferry so the gulls catch it in the air.", "Vapurun arkasından simit at, martılar havada yakalasın."],
    length: ["2 min", "2 dk"],
    howTo: [
      ["Pull back from the simit and let go, like a slingshot.", "Lead the gulls; the wind changes after every throw.", "Twenty throws."],
      ["Simitten geriye çek ve bırak, sapan gibi.", "Martıların önüne at; rüzgâr her atıştan sonra değişir.", "Yirmi atış."],
    ],
    record: () => num("feed-the-gulls:best", (b) => tx(`Best ${b} caught`, `Rekor ${b} yakalama`)),
    art: "gull",
    tags: ["skill"],
    component: () => import("./feed-the-gulls"),
  },
  {
    slug: "parallel-park",
    accent: "neutral",
    title: ["Parallel Park", "Park Et"],
    description: ["One gap, two cars. Park without touching anything.", "Bir boşluk, iki araba. Hiçbir yere sürtmeden park et."],
    length: ["3 min", "3 dk"],
    howTo: [
      ["Drive with the buttons or arrow keys.", "Stop inside the dashed box, straight and close to the curb.", "Three gaps, each tighter. Bumps cost points."],
      ["Düğmelerle ya da ok tuşlarıyla sür.", "Kesikli kutunun içinde, düz ve kaldırıma yakın dur.", "Üç boşluk, her biri daha dar. Çarpmak puan götürür."],
    ],
    record: () => num("parallel-park:best", (b) => tx(`Best ${b} points`, `Rekor ${b} puan`)),
    art: "park",
    tags: ["skill"],
    component: () => import("./parallel-park"),
  },
  {
    slug: "close-up",
    accent: "rose",
    title: ["Close Up", "Yakın Plan"],
    description: ["Guess the object from an extreme close-up. It zooms out slowly.", "Nesneyi aşırı yakın çekiminden tahmin et. Görüntü yavaşça uzaklaşır."],
    length: ["2 min", "2 dk"],
    howTo: [
      ["A drawing starts zoomed right in, then slowly zooms out.", "Pick what it is from four answers.", "Earlier guesses score more. Ten pictures."],
      ["Bir çizim çok yakından başlar, yavaşça uzaklaşır.", "Dört cevaptan ne olduğunu seç.", "Erken tahmin daha çok puan. On resim."],
    ],
    record: () => num("close-up:best", (b) => tx(`Best ${b} points`, `Rekor ${b} puan`)),
    art: "zoom",
    tags: ["perception"],
    component: () => import("./close-up"),
  },
  {
    slug: "skip-a-stone",
    accent: "blue",
    title: ["Skip a Stone", "Taş Sektir"],
    description: ["Pick a stone, find the angle, and count the skips.", "Bir taş seç, açıyı bul, kaç kez sektiğini say."],
    length: ["1 min", "1 dk"],
    howTo: [
      ["Pick a stone: flat ones forgive steeper angles.", "Tap to set the angle, then the power.", "Five throws; your best counts."],
      ["Bir taş seç: yassı taşlar dik açıları affeder.", "Açıyı, sonra gücü seçmek için dokun.", "Beş atış; en iyisi sayılır."],
    ],
    record: () => num("skip-a-stone:best", (b) => tx(`Best ${b} skips`, `Rekor ${b} sekme`)),
    art: "skip",
    tags: ["physics"],
    component: () => import("./skip-a-stone"),
  },
  {
    slug: "dominoes",
    accent: "green",
    title: ["Dominoes", "Domino"],
    description: ["Lay out a winding line of dominoes, then tip the first one into the bell.", "Kıvrımlı bir domino dizisi kur, sonra ilkini zile doğru it."],
    length: ["3 min", "3 dk"],
    howTo: [
      ["Draw a path from the first domino to the bell.", "Smooth curves only: sharp bends break the chain.", "Four tables. Spare tiles count."],
      ["İlk dominodan zile bir yol çiz.", "Sadece yumuşak kıvrımlar: keskin dönüşler zinciri koparır.", "Dört masa. Artan taşlar sayılır."],
    ],
    record: () => num("dominoes:best", (b) => tx(`Best ${b} spared`, `Rekor ${b} artan`)),
    art: "domino",
    tags: ["physics"],
    component: () => import("./dominoes"),
  },
  {
    slug: "odd-sock",
    accent: "teal",
    title: ["Odd Sock", "Tek Çorap"],
    description: ["Pair up a basket of socks and find the one that has no partner.", "Bir sepet çorabı eşleştir ve eşi olmayanı bul."],
    length: ["2 min", "2 dk"],
    howTo: [
      ["Tap two matching socks to pair them.", "Wrong pairs cost 3 seconds.", "Three baskets; the leftover is the odd sock."],
      ["Eşleşen iki çoraba dokun.", "Yanlış eşleştirme 3 saniye ekler.", "Üç sepet; sonda kalan tek çoraptır."],
    ],
    record: () => num("odd-sock:best", (b) => tx(`Best ${formatSeconds(b)}`, `Rekor ${formatSeconds(b)}`)),
    art: "sock",
    tags: ["attention"],
    component: () => import("./odd-sock"),
  },
  {
    slug: "right-there",
    accent: "coral",
    title: ["Right There", "Tam Orada"],
    description: ["A wheel spins. Stop the pointer exactly on the mark. It keeps speeding up.", "Bir çark dönüyor. İbreyi tam işarette durdur. Gittikçe hızlanıyor."],
    length: ["1 min", "1 dk"],
    howTo: [
      ["Tap or press Space when the pointer is inside the mark.", "The mark shrinks and the wheel speeds up.", "Three misses and it's over."],
      ["İbre işaretin içindeyken dokun ya da boşluğa bas.", "İşaret küçülür, çark hızlanır.", "Üç ıskada oyun biter."],
    ],
    record: () => num("right-there:best", (b) => tx(`Best ${b} hits`, `Rekor ${b} isabet`)),
    art: "wheel",
    tags: ["reflex"],
    component: () => import("./right-there"),
  },
  {
    slug: "moth",
    accent: "violet",
    title: ["Moth", "Pervane"],
    description: ["Guide a moth through the night from lamp to lamp. Don't hit anything.", "Bir pervaneyi lambadan lambaya gecenin içinden geçir. Hiçbir şeye çarpma."],
    length: ["2 min", "2 dk"],
    howTo: [
      ["The moth follows your pointer, a little late.", "Fly through lamps to keep your light up.", "Dodge branches and bats."],
      ["Pervane imlecini biraz gecikmeyle izler.", "Işığını korumak için lambalardan geç.", "Dallardan ve yarasalardan kaç."],
    ],
    record: () => num("moth:best", (b) => tx(`Best ${b} m`, `Rekor ${b} m`)),
    art: "moth",
    tags: ["skill"],
    component: () => import("./moth"),
  },
  {
    slug: "kite", accent: "sky", art: "kite", tags: ["skill"], title: ["Kite", "Uçurtma"], description: ["Keep a kite flying through gusts by letting the line out and reeling it in.", "İpi salarak ve sararak bir uçurtmayı rüzgârda havada tut."],
    length: ["1 min", "1 dk"],
    howTo: [
      ["Hold to pull the line: the kite climbs.", "Let go and it sinks.", "Stay in the shaded band for double points; don't strain the line in gusts."],
      ["İpi çekmek için basılı tut: uçurtma yükselir.", "Bırakınca alçalır.", "Gölgeli bantta kal, puan iki katı; sert rüzgârda ipi zorlama."],
    ],
    record: () => num("kite:best", (b) => tx(`Best ${b} points`, `Rekor ${b} puan`)),
    component: () => import("./kite"),
  },
  {
    slug: "lockpick", accent: "neutral", art: "lock", tags: ["skill"], title: ["Lockpick", "Kilit"], description: ["Feel for each pin and set it at just the right height. Quietly.", "Her pimi hisset ve tam doğru yükseklikte sabitle. Sessizce."],
    length: ["2 min", "2 dk"],
    howTo: [
      ["Lift the pick under a pin.", "Feel for the click at the right height.", "Set every pin to open the lock."],
      ["Kancayı bir pimin altına getirip kaldır.", "Doğru yükseklikteki tıkı hisset.", "Kilidi açmak için tüm pimleri oturt."],
    ],
    record: () => num("lockpick:best", (b) => tx(`Best ${formatSeconds(b)}`, `Rekor ${formatSeconds(b)}`)),
    component: () => import("./lockpick"),
  },
  {
    slug: "ferry-dock", accent: "blue", art: "ferry", tags: ["skill"], title: ["Ferry Dock", "Vapur"], description: ["Bring the ferry in against the pier without a bump.", "Vapuru iskeleye çarpmadan yanaştır."],
    length: ["2 min", "2 dk"],
    howTo: [
      ["Use the throttle and rudder to steer.", "Come alongside the pier slowly.", "A soft, close landing scores the most."],
      ["Gaz ve dümenle yönlendir.", "İskeleye yavaşça yanaş.", "Yumuşak ve yakın yanaşma en çok puanı getirir."],
    ],
    record: () => num("ferry-dock:best", (b) => tx(`Best ${b} points`, `Rekor ${b} puan`)),
    component: () => import("./ferry-dock"),
  },
  {
    slug: "marble-maze", accent: "amber", art: "maze", tags: ["physics"], title: ["Marble Maze", "Labirent Kutusu"], description: ["Tilt the box to roll the marble to the hole, around the traps.", "Kutuyu eğ, bilyeyi tuzakların etrafından deliğe yuvarla."],
    length: ["2 min", "2 dk"],
    howTo: [
      ["Point where the marble should roll; the box tilts.", "Steer around the holes.", "Reach the goal hole as fast as you can."],
      ["Bilyenin gideceği yeri göster; kutu eğilir.", "Deliklerin etrafından dolaş.", "Hedef deliğe olabildiğince hızlı ulaş."],
    ],
    record: () => num("marble-maze:best", (b) => tx(`Best ${formatSeconds(b)}`, `Rekor ${formatSeconds(b)}`)),
    component: () => import("./marble-maze"),
  },
  {
    slug: "fold-it", accent: "rose", art: "fold", tags: ["puzzle"], title: ["Fold It", "Katla"], description: ["Fold the paper in the right order so the dots line up.", "Kâğıdı doğru sırayla katla, noktalar üst üste gelsin."],
    length: ["3 min", "3 dk"],
    howTo: [
      ["Click a fold line to fold the paper.", "Fold in the right order.", "Make all the dots meet."],
      ["Kâğıdı katlamak için bir çizgiye tıkla.", "Doğru sırayla katla.", "Bütün noktaları üst üste getir."],
    ],
    record: () => num("fold-it:best", (b) => tx(`Best ${formatSeconds(b)}`, `Rekor ${formatSeconds(b)}`)),
    component: () => import("./fold-it"),
  },
  {
    slug: "sand-timer", accent: "amber", art: "hourglass", tags: ["puzzle"], title: ["Sand Timer", "Kum Saati"], description: ["Measure exactly nine minutes with a 4- and a 7-minute hourglass.", "4 ve 7 dakikalık kum saatleriyle tam dokuz dakikayı ölç."],
    length: ["3 min", "3 dk"],
    howTo: [
      ["Flip the hourglasses to start and stop them.", "Combine them to measure the target time.", "Use as few moves as you can."],
      ["Kum saatlerini çevirerek başlat ve durdur.", "Birleştirerek hedef süreyi ölç.", "Olabildiğince az hamle yap."],
    ],
    record: () => num("sand-timer:best", (b) => tx(`Best ${b} moves`, `Rekor ${b} hamle`)),
    component: () => import("./sand-timer"),
  },
  {
    slug: "plank-bridge", accent: "green", art: "bridge", tags: ["physics"], title: ["Plank Bridge", "Köprü"], description: ["Build a bridge from a few planks that will hold a cart.", "Birkaç tahtadan bir arabayı taşıyacak köprü kur."],
    length: ["3 min", "3 dk"],
    howTo: [
      ["Drag planks across the gap.", "Too long or too steep and they break.", "Get the cart across with planks to spare."],
      ["Tahtaları boşluğun üstüne sürükle.", "Fazla uzun ya da dik olursa kırılır.", "Arabayı tahta artırarak karşıya geçir."],
    ],
    record: () => num("plank-bridge:best", (b) => tx(`Best ${b} points`, `Rekor ${b} puan`)),
    component: () => import("./plank-bridge"),
  },
  {
    slug: "snapshot", accent: "violet", art: "camera", tags: ["reflex"], title: ["Snapshot", "Fotoğraf"], description: ["Press the shutter at the perfect moment: bird mid-air, wings wide.", "Deklanşöre tam anında bas: kuş havada, kanatlar açık."],
    length: ["1 min", "1 dk"],
    howTo: [
      ["Watch the bird.", "Click at the perfect moment: mid-air, wings wide.", "Sharp, centred shots score best."],
      ["Kuşu izle.", "Tam anında tıkla: havada, kanatlar açık.", "Net ve ortalanmış kareler en çok puanı alır."],
    ],
    record: () => num("snapshot:best", (b) => tx(`Best ${b} points`, `Rekor ${b} puan`)),
    component: () => import("./snapshot"),
  },
  {
    slug: "lighthouse", accent: "sky", art: "lighthouse", tags: ["strategy"], title: ["Lighthouse", "Fener"], description: ["Sweep your beam to guide ships past the rocks at night.", "Gece gemileri kayaların arasından geçirmek için ışığını çevir."],
    length: ["2 min", "2 dk"],
    howTo: [
      ["Move your pointer to aim the beam.", "Lit ships steer for the harbour.", "Ships in the dark may hit the rocks."],
      ["Işığı yönlendirmek için imleci oynat.", "Işıktaki gemiler limana yönelir.", "Karanlıktaki gemiler kayalara çarpabilir."],
    ],
    record: () => num("lighthouse:best", (b) => tx(`Best ${b} ships`, `Rekor ${b} gemi`)),
    component: () => import("./lighthouse"),
  },
  {
    slug: "scoop", accent: "rose", art: "icecream", tags: ["skill"], title: ["Scoop", "Dondurma"], description: ["Catch falling scoops on a cone and build the tallest ice cream.", "Düşen topları külahta yakala, en uzun dondurmayı yap."],
    length: ["2 min", "2 dk"],
    howTo: [
      ["Move the cone with your pointer.", "Catch scoops on top of the stack.", "Off-centre catches make it lean; drop three and it's over."],
      ["Külahı imleçle oynat.", "Topları yığının tepesinde yakala.", "Kenardan yakalamak yığını eğer; üç top düşerse biter."],
    ],
    record: () => num("scoop:best", (b) => tx(`Best ${b} scoops`, `Rekor ${b} top`)),
    component: () => import("./scoop"),
  },
  {
    slug: "gone-fishing", accent: "teal", art: "fish", tags: ["skill"], title: ["Gone Fishing", "Balık Tut"], description: ["Cast, wait for the bite, and reel in without snapping the line.", "Olta at, vurmasını bekle, misinayı koparmadan çek."],
    length: ["2 min", "2 dk"],
    howTo: [
      ["Cast the line.", "Wait for the bite, then hook it.", "Reel in without snapping the line."],
      ["Oltayı at.", "Vurmasını bekle, sonra tak.", "Misinayı koparmadan çek."],
    ],
    record: () => num("gone-fishing:best", (b) => tx(`Best ${(b / 1000).toFixed(1)} kg`, `Rekor ${(b / 1000).toFixed(1)} kg`)),
    component: () => import("./gone-fishing"),
  },
  {
    slug: "pottery", accent: "coral", art: "vase", tags: ["perception"], title: ["Pottery", "Çömlek"], description: ["Shape clay on a spinning wheel to match the vase on the shelf.", "Dönen tornada kili raftaki vazoya benzet."],
    length: ["2 min", "2 dk"],
    howTo: [
      ["Press on the spinning clay.", "Drag to push the wall in or out at that height.", "Match the dashed outline."],
      ["Dönen kile bas.", "O yükseklikte duvarı içe ya da dışa sürükle.", "Kesikli çizgiye benzet."],
    ],
    record: () => num("pottery:best", (b) => tx(`Best ${b}% match`, `Rekor %${b} eşleşme`)),
    component: () => import("./pottery"),
  },
  {
    slug: "cat-nap", accent: "neutral", art: "cat", tags: ["patience"], title: ["Cat Nap", "Kedi Uykusu"], description: ["Tiptoe past a sleeping cat. Freeze whenever it stirs.", "Uyuyan bir kedinin yanından parmak ucunda geç. Kıpırdarsa dur."],
    length: ["1 min", "1 dk"],
    howTo: [
      ["Hold to tiptoe forward.", "Freeze when the cat stirs.", "Reach the other side without waking it."],
      ["İlerlemek için basılı tut.", "Kedi kıpırdarsa dur.", "Uyandırmadan karşıya geç."],
    ],
    record: () => num("cat-nap:best", (b) => tx(`Best ${formatSeconds(b)}`, `Rekor ${formatSeconds(b)}`)),
    component: () => import("./cat-nap"),
  },
  {
    slug: "bake", accent: "amber", art: "bread", tags: ["perception"], title: ["Bake", "Ekmek"], description: ["Take each loaf out at the perfect golden brown. Not a second late.", "Her somunu tam altın renginde çıkar. Bir saniye bile geç kalma."],
    length: ["1 min", "1 dk"],
    howTo: [
      ["Each oven bakes a loaf.", "Click it at the perfect golden brown.", "Pale or burnt loaves cost points."],
      ["Her fırın bir somun pişirir.", "Tam altın renginde tıkla.", "Soluk ya da yanık somunlar puan götürür."],
    ],
    record: () => num("bake:best", (b) => tx(`Best ${b} points`, `Rekor ${b} puan`)),
    component: () => import("./bake"),
  },
  {
    slug: "shelf-life", accent: "blue", art: "shelf", tags: ["puzzle"], title: ["Shelf Life", "Raf"], description: ["Fit odd-shaped groceries onto the shelf with no space wasted.", "Garip şekilli alışverişi rafa boşluk bırakmadan yerleştir."],
    length: ["3 min", "3 dk"],
    howTo: [
      ["Pick an item from the tray; click again to rotate.", "Click where it should go on the shelf.", "Fill every gap."],
      ["Tepsiden bir ürün seç; döndürmek için tekrar tıkla.", "Raftaki yerine tıkla.", "Bütün boşlukları doldur."],
    ],
    record: () => num("shelf-life:best", (b) => tx(`Best ${formatSeconds(b)}`, `Rekor ${formatSeconds(b)}`)),
    component: () => import("./shelf-life"),
  },
  {
    slug: "umbrella", accent: "sky", art: "umbrella", tags: ["reflex"], title: ["Umbrella", "Şemsiye"], description: ["Keep someone dry on a walk home through shifting rain.", "Değişen yağmurda eve yürüyen birini kuru tut."],
    length: ["1 min", "1 dk"],
    howTo: [
      ["The umbrella follows your pointer.", "Wind blows the rain sideways: hold it upwind.", "Get home as dry as you can."],
      ["Şemsiye imleci izler.", "Rüzgâr yağmuru yana savurur: rüzgâra doğru tut.", "Eve olabildiğince kuru var."],
    ],
    record: () => num("umbrella:best", (b) => tx(`Best ${b}% dry`, `Rekor %${b} kuru`)),
    component: () => import("./umbrella"),
  },
  {
    slug: "star-map", accent: "violet", art: "stars", tags: ["memory"], title: ["Star Map", "Takımyıldız"], description: ["See a constellation for a moment, then draw it from memory.", "Bir takımyıldızı bir an gör, sonra aklından çiz."],
    length: ["2 min", "2 dk"],
    howTo: [
      ["Study the constellation.", "When it fades, click the stars in order.", "Draw it from memory."],
      ["Takımyıldızı incele.", "Kaybolunca yıldızlara sırayla tıkla.", "Aklından çiz."],
    ],
    record: () => num("star-map:best", (b) => tx(`Best ${b} points`, `Rekor ${b} puan`)),
    component: () => import("./star-map"),
  },
  {
    slug: "snowman", accent: "sky", art: "snowman", tags: ["physics"], title: ["Snowman", "Kardan Adam"], description: ["Roll three snowballs to the right sizes and stack them.", "Üç kar topunu doğru boylarda yuvarla ve üst üste koy."],
    length: ["2 min", "2 dk"],
    howTo: [
      ["Hold to roll a snowball; it grows faster as it gets bigger.", "Let go when it matches the dashed circle.", "Each ball must be smaller than the one below."],
      ["Kar topu yuvarlamak için basılı tut; büyüdükçe hızlanır.", "Kesikli daireye eşit olunca bırak.", "Her top alttakinden küçük olmalı."],
    ],
    record: () => num("snowman:best", (b) => tx(`Best ${b} points`, `Rekor ${b} puan`)),
    component: () => import("./snowman"),
  },
  {
    slug: "watering", accent: "green", art: "watering", tags: ["strategy"], title: ["Watering", "Bahçe"], description: ["Keep a garden alive: water each plant before it wilts, but not too much.", "Bir bahçeyi yaşat: her bitkiyi solmadan sula, ama fazla değil."],
    length: ["1 min", "1 dk"],
    howTo: [
      ["Click a plant to water it.", "Keep each gauge between the two marks.", "Healthy plants earn points every second."],
      ["Sulamak için bitkiye tıkla.", "Her göstergeyi iki işaret arasında tut.", "Sağlıklı bitkiler her saniye puan kazandırır."],
    ],
    record: () => num("watering:best", (b) => tx(`Best ${b} points`, `Rekor ${b} puan`)),
    component: () => import("./watering"),
  },
  {
    slug: "tightrope", accent: "coral", art: "rope", tags: ["skill"], title: ["Tightrope", "İp Cambazı"], description: ["Walk the rope from one roof to the other, balancing with a pole.", "Bir çatıdan ötekine ipte yürü, sopayla dengede kal."],
    length: ["2 min", "2 dk"],
    howTo: [
      ["The walker crosses on their own.", "Press on the side they lean towards to push them back.", "Watch out for gusts."],
      ["Cambaz kendi yürür.", "Yattığı tarafa basarak onu geri it.", "Rüzgâra dikkat."],
    ],
    record: () => num("tightrope:best", (b) => tx(`Best ${formatSeconds(b)}`, `Rekor ${formatSeconds(b)}`)),
    component: () => import("./tightrope"),
  },
  {
    slug: "peekaboo", accent: "teal", art: "hide", tags: ["attention"], title: ["Peekaboo", "Saklambaç"], description: ["Spot the animals hiding in a busy pen drawing.", "Kalabalık bir çizimde saklanan hayvanları bul."],
    length: ["1 min", "1 dk"],
    howTo: [
      ["Eyes peek out of the bushes.", "Click them before they hide.", "Clicking an empty bush costs a point."],
      ["Çalılardan gözler belirir.", "Saklanmadan önce tıkla.", "Boş çalıya tıklamak bir puan götürür."],
    ],
    record: () => num("peekaboo:best", (b) => tx(`Best ${b} points`, `Rekor ${b} puan`)),
    component: () => import("./peekaboo"),
  },
  {
    slug: "paper-boat", accent: "blue", art: "boat", tags: ["physics"], title: ["Paper Boat", "Kâğıt Gemi"], description: ["Blow a paper boat down a stream, around rocks and whirlpools.", "Kâğıttan bir gemiyi üfleyerek dereden aşağı, kayaların ve girdapların etrafından geçir."],
    length: ["2 min", "2 dk"],
    howTo: [
      ["Tap beside the boat to blow it the other way.", "Dodge rocks, banks and whirlpools.", "Collect leaves for bonus distance."],
      ["Gemiyi öbür yana üflemek için yanına dokun.", "Kayalardan, kıyıdan ve girdaplardan kaç.", "Ek mesafe için yaprak topla."],
    ],
    record: () => num("paper-boat:best", (b) => tx(`Best ${b} m`, `Rekor ${b} m`)),
    component: () => import("./paper-boat"),
  },
];

/** Planned games: listed under "On the way" until they're built. */
const planned: Entry[] = [
  { slug: "hot-air", accent: "coral", art: "balloon", tags: ["physics"], title: ["Hot Air", "Balon"], description: ["Burn and vent a hot-air balloon to ride the right winds home.", "Doğru rüzgârı yakalamak için balonu ısıt ya da havasını sal."] },
  { slug: "jigsaw", accent: "teal", art: "jigsaw", tags: ["puzzle"], title: ["Jigsaw", "Yapboz"], description: ["A small puzzle with pieces that only fit one way. Against the clock.", "Parçaları tek bir şekilde oturan küçük bir yapboz. Zamana karşı."] },
  { slug: "darts", accent: "rose", art: "darts", tags: ["skill"], title: ["Darts", "Dart"], description: ["Your hand sways a little. Throw when it settles on the bullseye.", "Elin biraz sallanıyor. Tam ortaya oturduğu an at."] },
  { slug: "beekeeper", accent: "amber", art: "bee", tags: ["strategy"], title: ["Beekeeper", "Arıcı"], description: ["Send bees to the flowers in bloom before the honey runs dry.", "Bal bitmeden arıları açan çiçeklere yolla."] },
  { slug: "sewing", accent: "violet", art: "needle", tags: ["skill"], title: ["Sewing", "Dikiş"], description: ["Follow the dashed line with neat, even stitches.", "Kesikli çizgiyi düzgün ve eşit dikişlerle izle."] },
  { slug: "lantern", accent: "amber", art: "lantern", tags: ["calm"], title: ["Lanterns", "Fenerler"], description: ["Light a row of paper lanterns in the order they were shown.", "Bir sıra kâğıt feneri gösterildikleri sırayla yak."] },
  { slug: "tea-leaves", accent: "green", art: "cup", tags: ["luck"], title: ["Tea Leaves", "Fal"], description: ["Read the shapes in the cup. Every reading tells a short story.", "Fincandaki şekilleri oku. Her fal kısa bir hikâye anlatır."] },
];

export const games: Game[] = [...playable, ...planned].map(make);

export const getGame = (slug: string) => games.find((g) => g.slug === slug);
