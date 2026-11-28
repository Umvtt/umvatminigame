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
} satisfies Record<string, Pair>;

const pick = (p: Pair) => tx(p[0], p[1]);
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
    description: ["Stop a timer you can't see at exactly 10, 30 or 60 seconds. How long is your inner minute?", "Göremediğin bir sayacı tam 10, 30 ya da 60. saniyede durdur. Senin içindeki bir dakika ne kadar?"],
    length: ["1 min", "1 dk"],
    howTo: [
      ["Pick 10, 30 or 60 seconds.", "Press start. There's no clock on screen.", "Press stop (or Space) when you think the time is up."],
      ["10, 30 ya da 60 saniyeyi seç.", "Başlat'a bas. Ekranda saat yok.", "Sürenin dolduğunu düşündüğünde Durdur'a (ya da boşluğa) bas."],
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
    description: ["Pick a raindrop and watch it race down the window. Pure luck. Somehow tense.", "Bir yağmur damlası seç ve camdan aşağı yarışını izle. Tamamen şans. Yine de gergin."],
    length: ["30 sec", "30 sn"],
    howTo: [
      ["Pick one of the five raindrops.", "Watch. Drops stick, slip, and speed up when they swallow smaller ones.", "First to the bottom wins."],
      ["Beş damladan birini seç.", "İzle. Damlalar takılır, kayar, küçükleri yutunca hızlanır.", "Aşağıya ilk varan kazanır."],
    ],
    record: () => { const s = readJSON<{ races: number; wins: number }>("raindrop-race:stats", { races: 0, wins: 0 }); return s.races ? tx(`${s.wins} wins in ${s.races}`, `${s.races} yarışta ${s.wins} galibiyet`) : null; },
    art: "rain",
    tags: ["luck"],
    component: () => import("./raindrop-race"),
  },
];

/** Planned games: listed under "On the way" until they're built. */
const planned: Entry[] = [
  { slug: "straight-line", accent: "neutral", art: "line", tags: ["perception"], title: ["Straight Line", "Dümdüz"], description: ["Draw a straight line freehand. A ruler will judge you.", "Elinle dümdüz bir çizgi çiz. Bir cetvel seni yargılayacak."] },
  { slug: "stack-it", accent: "amber", art: "stack", tags: ["physics"], title: ["Stack It", "Üst Üste"], description: ["Stack wobbly household things as high as they'll go before it all comes down.", "Sallanan ev eşyalarını her şey devrilmeden önce olabildiğince yükseğe diz."] },
  { slug: "echo", accent: "violet", art: "beat", tags: ["rhythm"], title: ["Echo", "Yankı"], description: ["Hear a rhythm, tap it back. It gets longer every time you get it right.", "Bir ritim duy, aynısını vur. Her doğru denemede biraz daha uzar."] },
  { slug: "balance", accent: "coral", art: "pole", tags: ["skill"], title: ["Balance", "Denge"], description: ["Keep a broom balanced on your cursor. Easy for about three seconds.", "İmlecinin ucunda bir süpürgeyi dengede tut. İlk üç saniye kolay."] },
  { slug: "mix-to-match", accent: "rose", art: "mix", tags: ["perception"], title: ["Mix to Match", "Rengi Tuttur"], description: ["Mix three paints until you match the colour on the card.", "Karttaki rengi tutturana kadar üç boyayı karıştır."] },
  { slug: "ant-trail", accent: "green", art: "ants", tags: ["strategy"], title: ["Ant Trail", "Karınca Yolu"], description: ["Drop crumbs to lead a line of ants home without losing any.", "Kırıntı bırakarak karıncaları hiçbirini kaybetmeden yuvaya götür."] },
  { slug: "shadow-match", accent: "sky", art: "shadow", tags: ["puzzle"], title: ["Shadow Match", "Gölge Oyunu"], description: ["Turn a strange object until its shadow matches the shape on the wall.", "Garip bir nesneyi çevir, gölgesi duvardaki şekle uysun."] },
  { slug: "untangle", accent: "teal", art: "knot", tags: ["puzzle"], title: ["Untangle", "Düğüm"], description: ["Drag the dots until no lines cross. Then it gets worse.", "Noktaları sürükle, hiçbir çizgi kesişmesin. Sonra iş zorlaşıyor."] },
  { slug: "green-light", accent: "amber", art: "traffic", tags: ["strategy"], title: ["Green Light", "Yeşil Işık"], description: ["Run one busy crossroads. Keep traffic moving and nobody honking.", "Kalabalık bir kavşağı sen yönet. Trafik aksamasın, kimse korna çalmasın."] },
  { slug: "low-to-high", accent: "violet", art: "tones", tags: ["hearing"], title: ["Low to High", "Pesten Tize"], description: ["Put five tones in order from lowest to highest. Then six. Then seven.", "Beş sesi pesten tize sırala. Sonra altı. Sonra yedi."] },
  { slug: "bubble-wrap", accent: "blue", art: "bubbles", tags: ["calm"], title: ["Bubble Wrap", "Patpat"], description: ["An endless sheet of bubble wrap. Some bubbles are tougher than others.", "Bitmeyen bir balonlu naylon. Bazı baloncuklar ötekilerden daha inatçı."] },
  { slug: "pour-the-tea", accent: "coral", art: "tea", tags: ["skill"], title: ["Pour the Tea", "Çay Koy"], description: ["Fill a tulip glass to the line without spilling, and get the colour just right.", "İnce belli bardağı taşırmadan doldur, rengi tavşan kanı tutsun."] },
  { slug: "feed-the-gulls", accent: "sky", art: "gull", tags: ["skill"], title: ["Feed the Gulls", "Martılar"], description: ["Toss bits of simit off the back of a ferry. The gulls have opinions.", "Vapurun arkasından simit at. Martıların kendi fikirleri var."] },
  { slug: "parallel-park", accent: "neutral", art: "park", tags: ["skill"], title: ["Parallel Park", "Park Et"], description: ["One gap, two cars, one try. Park without touching anything.", "Bir boşluk, iki araba, tek şans. Hiçbir yere sürtmeden park et."] },
  { slug: "close-up", accent: "rose", art: "zoom", tags: ["perception"], title: ["Close Up", "Yakın Plan"], description: ["Guess an everyday object from an extreme close-up. It zooms out slowly.", "Gündelik bir nesneyi aşırı yakın çekiminden tahmin et. Görüntü yavaşça uzaklaşıyor."] },
  { slug: "skip-a-stone", accent: "blue", art: "skip", tags: ["physics"], title: ["Skip a Stone", "Taş Sektir"], description: ["Pick a flat stone, find the angle, and count the skips.", "Yassı bir taş seç, açıyı bul, kaç kez sektiğini say."] },
  { slug: "dominoes", accent: "green", art: "domino", tags: ["physics"], title: ["Dominoes", "Domino"], description: ["Lay out a long, winding line of dominoes, then tip the first one.", "Uzun, kıvrımlı bir domino dizisi kur, sonra ilkini it."] },
  { slug: "odd-sock", accent: "teal", art: "sock", tags: ["attention"], title: ["Odd Sock", "Tek Çorap"], description: ["A whole basket of laundry, and one sock has no partner. Find it.", "Koca bir çamaşır sepeti ve bir çorabın eşi yok. Onu bul."] },
  { slug: "right-there", accent: "coral", art: "wheel", tags: ["reflex"], title: ["Right There", "Tam Orada"], description: ["A wheel spins. Stop it exactly on the mark. It keeps speeding up.", "Bir çark dönüyor. Tam işarette durdur. Gittikçe hızlanıyor."] },
  { slug: "moth", accent: "violet", art: "moth", tags: ["calm"], title: ["Moth", "Pervane"], description: ["Guide a moth through the night with a lamp. Don't let it get too close.", "Bir pervaneyi lambayla gecenin içinden geçir. Işığa fazla yaklaşmasın."] },
];

export const games: Game[] = [...playable, ...planned].map(make);

export const getGame = (slug: string) => games.find((g) => g.slug === slug);
