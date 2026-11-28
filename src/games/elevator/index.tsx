import { useCallback, useEffect, useRef, useState } from "react";
import Result from "../../components/Result";
import { useLocalStorage } from "../../hooks/useLocalStorage";
import { markPlayed } from "../../lib/progress";
import { play } from "../../lib/sound";

type Flags = Record<string, boolean>;
type Choice = {
  text: string;
  reply: string | ((f: Flags) => string);
  awk: number | ((f: Flags) => number);
  set?: string;
};
type Beat = { floor: number; scene: string; doors?: boolean; choices: Choice[] };

const START_AWK = 20;
const BEAT_SECONDS = 10;
const SILENCE: Choice = { text: "", reply: "You say nothing for slightly too long.", awk: 12 };

const BEATS: Beat[] = [
  {
    floor: 2,
    scene: "The doors close. It's just you and a stranger holding a very large plant. A leaf brushes your shoulder.",
    choices: [
      { text: "“Nice plant.”", reply: "“Thanks. It's not mine. I'm returning it.” They don't explain further.", awk: 4, set: "plant" },
      { text: "Say nothing. Watch the floor numbers.", reply: "The stranger also watches the floor numbers. For a moment, you are united.", awk: 8 },
      { text: "“Is that a ficus?”", reply: "“It's a monstera.” A pause. “Close, though.”", awk: 14 },
    ],
  },
  {
    floor: 4,
    scene: "“So,” the stranger says. “Which floor?”",
    choices: [
      { text: "“Same as you, probably.”", reply: "Neither of you has pressed a button yet. You both realise this at the same time.", awk: 18 },
      { text: "“Twelve. The top.”", reply: "“Fancy,” they say, in a way you can't quite read.", awk: 0 },
      { text: "Press every button.", reply: "Every floor lights up. The stranger says nothing. The elevator says nothing.", awk: 35, set: "allButtons" },
    ],
  },
  {
    floor: 6,
    doors: true,
    scene: "The elevator stops. The doors open. Nobody is there. The doors close again, slowly, as if judging you.",
    choices: [
      { text: "“Ghosts.”", reply: "The stranger laughs. Actually laughs.", awk: -15, set: "laughed" },
      { text: "Pretend to check your phone.", reply: "You have no notifications. You scroll anyway, with purpose.", awk: 6 },
      { text: "Hold the door for no one.", reply: "You hold it for a respectful three seconds. For whom? Nobody knows.", awk: 18 },
    ],
  },
  {
    floor: 8,
    scene: "“Do you work here?” they ask.",
    choices: [
      { text: "“No. I just ride elevators.”", reply: "“For fun?” “For fun.” They shift the plant slightly between you.", awk: 16 },
      { text: "“Yes. In accounting.”", reply: "“Oh, me too.” You do not work in accounting.", awk: 6, set: "accounting" },
      { text: "“Do you?”", reply: "“Third day,” they say. “I still don't know where the bathrooms are.”", awk: -4, set: "newbie" },
    ],
  },
  {
    floor: 10,
    scene: "The elevator hums. Two floors to go. This is always the longest part.",
    choices: [
      {
        text: "Hum along.",
        reply: (f) => (f.laughed ? "The stranger, impossibly, harmonises. It's beautiful. It's terrible." : "They do not hum along. You hum alone."),
        awk: (f) => (f.laughed ? -18 : 22),
      },
      { text: "“Good luck with the plant.”", reply: "“Thanks. It's been a journey.” The plant rustles, as if agreeing.", awk: -10 },
      { text: "Compliment their shoes.", reply: "“They're the same as yours,” they say. You look down. They are.", awk: 10 },
    ],
  },
];

type Ending = { id: string; title: string; text: string };
function endingFor(awk: number, f: Flags): Ending {
  if (f.allButtons)
    return { id: "local", title: "The Local Stop", text: "The elevator stops at every single floor. You both step out at twelve, eleven minutes later. Neither of you will ever speak of this." };
  if (awk <= 15)
    return {
      id: "friend",
      title: "A New Friend",
      text: f.accounting
        ? "At twelve they say, “See you in accounting!” You now have to learn accounting."
        : f.newbie
          ? "You show them where the bathrooms are. It's the start of a beautiful friendship."
          : "At twelve they say, “See you around.” And you will. You'll both take this elevator at exactly this time, every day, on purpose.",
    };
  if (awk <= 45) return { id: "fine", title: "Perfectly Normal", text: "The doors open. You nod. They nod. It was fine. It was totally, completely fine." };
  if (awk <= 75) return { id: "early", title: "The Early Exit", text: "At eleven they get out, a floor early. Floor eleven is a storage room. They stay in there for a while." };
  return { id: "stairs", title: "Legendary", text: "On the way back down, they take the stairs. All twelve floors. You both know why." };
}
const ALL_ENDINGS = ["friend", "fine", "early", "stairs", "local"];
const TITLES: Record<string, string> = { friend: "A New Friend", fine: "Perfectly Normal", early: "The Early Exit", stairs: "Legendary", local: "The Local Stop" };
const HINTS: Record<string, string> = {
  friend: "Be a little warmer. Laughter helps.",
  fine: "Somewhere in the middle. Not too much, not too little.",
  early: "Get properly uncomfortable. Not legendary, just bad.",
  stairs: "Make it as awkward as humanly possible.",
  local: "There's a button you shouldn't press. Well, several.",
};

const clampAwk = (v: number) => Math.max(0, Math.min(100, v));
const mood = (awk: number) => (awk <= 20 ? "comfortable" : awk <= 45 ? "fine" : awk <= 75 ? "uneasy" : "unbearable");
const MOOD_LABEL: Record<string, string> = { comfortable: "Comfortable", fine: "Fine", uneasy: "Uneasy", unbearable: "Unbearable" };

/** The elevator, the stranger and their plant. The stranger's face follows the awkwardness. */
function Scene({ floor, open, awk, laughing }: { floor: number; open: boolean; awk: number; laughing: boolean }) {
  const m = laughing ? "laugh" : mood(awk);
  const mouth = {
    laugh: "M291 126 Q300 136 309 126 Z",
    comfortable: "M292 126 Q300 132 308 126",
    fine: "M293 128 H307",
    uneasy: "M293 129 Q300 126 307 129",
    unbearable: "M292 128 Q296 125 300 128 T308 128",
  }[m];
  return (
    <svg className="elv-scene-art" viewBox="0 0 400 300" aria-hidden>
      {/* floor indicator */}
      <rect className="elv-ind" x="70" y="12" width="120" height="26" rx="3" />
      {Array.from({ length: 12 }, (_, i) => (
        <circle key={i} className={`elv-ind-dot ${i + 1 === floor ? "is-on" : i + 1 < floor ? "is-past" : ""}`} cx={80 + i * 9.1} cy="25" r="2.4" />
      ))}
      {/* doorway and doors */}
      <rect className="elv-frame" x="50" y="48" width="160" height="232" />
      <g className="elv-corridor">
        <path d="M60 270 L120 210 H140 L200 270" />
        <path d="M120 210 V90 H140 V210" />
      </g>
      <g clipPath="url(#elv-clip)">
        <rect className={`elv-door left ${open ? "is-open" : ""}`} x="52" y="50" width="78" height="228" />
        <rect className={`elv-door right ${open ? "is-open" : ""}`} x="130" y="50" width="78" height="228" />
      </g>
      <clipPath id="elv-clip"><rect x="52" y="50" width="156" height="228" /></clipPath>
      {/* call panel */}
      <rect className="elv-panel-art" x="224" y="140" width="14" height="40" rx="2" />
      <circle className="elv-btn" cx="231" cy="152" r="3" />
      <circle className="elv-btn" cx="231" cy="168" r="3" />
      {/* the stranger */}
      <g className={`elv-stranger mood-${m}`}>
        <path className="elv-body" d="M268 280 C266 220 272 168 300 160 C328 168 334 220 332 280" />
        <circle className="elv-head" cx="300" cy="120" r="20" />
        <circle className="elv-eye" cx={m === "uneasy" || m === "unbearable" ? 295 : 293} cy="117" r="1.8" />
        <circle className="elv-eye" cx={m === "uneasy" || m === "unbearable" ? 307 : 307} cy="117" r="1.8" />
        <path className="elv-mouth" d={mouth} />
        {m === "unbearable" && <path className="elv-sweat" d="M318 108 q3 5 0 8 q-3 -3 0 -8" />}
        {/* the very large plant */}
        <path className="elv-pot" d="M282 214 H322 L317 246 H287 Z" />
        <g className="elv-plant">
          <path d="M302 214 C300 186 296 160 286 132" />
          <path className="elv-leaf" d="M286 132 C262 126 246 104 250 82 C272 86 288 106 286 132 Z" />
          <path className="elv-leaf" d="M304 186 C326 176 346 152 344 128 C320 132 304 158 304 186 Z" />
          <path className="elv-leaf" d="M300 204 C278 200 258 186 254 166 C276 166 296 182 300 204 Z" />
        </g>
        <path className="elv-arm" d="M276 190 C270 206 276 220 286 226 M324 190 C330 206 324 220 314 226" />
      </g>
      <path className="elv-floorline" d="M10 280 H390" />
    </svg>
  );
}

export default function Elevator() {
  const [found, setFound] = useLocalStorage<string[]>("elevator:endings", []);
  const [phase, setPhase] = useState<"lobby" | "beat" | "reply" | "end">("lobby");
  const [beat, setBeat] = useState(0);
  const [floor, setFloor] = useState(1);
  const [awk, setAwk] = useState(START_AWK);
  const [flags, setFlags] = useState<Flags>({});
  const [reply, setReply] = useState("");
  const [delta, setDelta] = useState<number | null>(null);
  const [left, setLeft] = useState(BEAT_SECONDS);
  const [ending, setEnding] = useState<Ending | null>(null);
  const [doors, setDoors] = useState(true);
  const [laughing, setLaughing] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const timeouts = useRef<number[]>([]);
  const firstChoice = useRef<HTMLButtonElement>(null);
  const later = (fn: () => void, ms: number) => { timeouts.current.push(window.setTimeout(fn, ms)); };

  // floor counter rolls up between beats
  const rideTo = (target: number, then: () => void) => {
    window.clearInterval(timer.current);
    timer.current = window.setInterval(() => {
      setFloor((f) => {
        if (f >= target) {
          window.clearInterval(timer.current);
          later(then, 250);
          return f;
        }
        play("tick");
        return f + 1;
      });
    }, 420);
  };

  const openBeat = (b: number) => {
    setBeat(b);
    setLeft(BEAT_SECONDS);
    setDelta(null);
    setPhase("beat");
    if (BEATS[b].doors) {
      play("ding");
      setDoors(true);
      later(() => setDoors(false), 2600);
    }
  };

  const enter = () => {
    timeouts.current.forEach((t) => window.clearTimeout(t));
    timeouts.current = [];
    setAwk(START_AWK);
    setFlags({});
    setFloor(1);
    setBeat(0);
    setEnding(null);
    setDelta(null);
    setLaughing(false);
    setPhase("reply");
    setReply("Floor 1. You step in. The doors close behind you.");
    play("tap");
    setDoors(false);
    later(() => rideTo(BEATS[0].floor, () => openBeat(0)), 600);
  };

  const choose = useCallback((c: Choice) => {
    const f = c.set ? { ...flags, [c.set]: true } : flags;
    const d = typeof c.awk === "function" ? c.awk(f) : c.awk;
    const nextAwk = clampAwk(awk + d);
    setFlags(f);
    setAwk(nextAwk);
    setDelta(nextAwk - awk);
    setReply(typeof c.reply === "function" ? c.reply(f) : c.reply);
    setPhase("reply");
    setDoors(false);
    play(d < 0 ? "success" : d >= 15 ? "thud" : "blip");
    if (c.set === "laughed" || (f.laughed && c.text === "Hum along.")) {
      setLaughing(true);
      later(() => setLaughing(false), 2400);
    }
    const nb = beat + 1;
    later(() => {
      if (nb < BEATS.length) rideTo(BEATS[nb].floor, () => openBeat(nb));
      else
        rideTo(12, () => {
          const e = endingFor(nextAwk, f);
          setEnding(e);
          if (!found.includes(e.id)) setFound([...found, e.id]);
          setDoors(true);
          setPhase("end");
          play("ding");
          markPlayed("elevator");
        });
    }, 2600);
  }, [awk, beat, flags, found]);

  // the silence timer
  useEffect(() => {
    if (phase !== "beat") return;
    firstChoice.current?.focus({ preventScroll: true });
    const id = window.setInterval(() => setLeft((s) => Math.max(0, s - 0.1)), 100);
    return () => window.clearInterval(id);
  }, [phase, beat]);
  useEffect(() => {
    if (phase === "beat" && left <= 0) choose(SILENCE);
  }, [left, phase, choose]);

  // keyboard: 1/2/3 (or A/B/C) to answer
  useEffect(() => {
    if (phase !== "beat") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = "123abc".indexOf(e.key.toLowerCase());
      if (k < 0) return;
      const c = BEATS[beat].choices[k % 3];
      if (c) { e.preventDefault(); choose(c); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, beat, choose]);

  useEffect(() => () => {
    window.clearInterval(timer.current);
    timeouts.current.forEach((t) => window.clearTimeout(t));
  }, []);

  const b = BEATS[beat];
  const m = mood(awk);
  const unfound = ALL_ENDINGS.find((id) => !found.includes(id));

  return (
    <div className="elv">
      <div className="elv-stage">
        <div className="elv-visual">
          <Scene floor={floor} open={phase === "lobby" || doors} awk={awk} laughing={laughing} />
          <div className="elv-floor" aria-label={`Floor ${floor}`}>
            <span className="elv-arrow" aria-hidden>{phase === "end" || phase === "lobby" ? "■" : "▲"}</span>
            <span key={floor} className="elv-num mono">{String(floor).padStart(2, "0")}</span>
          </div>
        </div>

        <div className="elv-side">
          <div className="elv-meter">
            <div className="elv-meter-label mono">
              <span>Awkwardness</span>
              <span>{MOOD_LABEL[m]} · {Math.round(awk)}</span>
            </div>
            <div className={`elv-meter-track mood-${m}`} aria-hidden>
              <i style={{ transform: `scaleX(${awk / 100})` }} />
              <b style={{ left: "20%" }} /><b style={{ left: "45%" }} /><b style={{ left: "75%" }} />
            </div>
            {delta !== null && (
              <p key={`${beat}-${delta}`} className={`elv-delta mono ${delta < 0 ? "is-down" : delta > 0 ? "is-up" : ""}`}>
                {delta === 0 ? "No change" : delta < 0 ? `▼ ${-delta} less awkward` : `▲ ${delta} more awkward`}
              </p>
            )}
          </div>

          <div className="elv-dialogue">
            {phase === "lobby" && (
              <>
                <p className="elv-text">You're in a lobby. The elevator arrives with a soft ding. Someone is already inside, holding a plant that is frankly too big for an elevator.</p>
                <button type="button" className="button button-lg" onClick={enter}>Step in <span className="arrow" aria-hidden>→</span></button>
              </>
            )}

            {phase === "beat" && (
              <>
                <p key={`s${beat}`} className="elv-text">{b.scene}</p>
                <div className="elv-choices" role="group" aria-label="What do you say?">
                  {b.choices.map((c, k) => (
                    <button key={k} ref={k === 0 ? firstChoice : undefined} type="button" className="elv-choice" onClick={() => choose(c)}>
                      <kbd className="mono" aria-hidden>{k + 1}</kbd>
                      <span>{c.text}</span>
                    </button>
                  ))}
                </div>
                <div className={`elv-silence ${left < 3.5 ? "is-low" : ""}`}>
                  <div className="elv-silence-track" aria-hidden><i style={{ transform: `scaleX(${left / BEAT_SECONDS})` }} /></div>
                  <span className="mono">You'll say nothing in {Math.ceil(left)}s</span>
                </div>
              </>
            )}

            {phase === "reply" && <p key={reply} className="elv-text elv-reply" aria-live="polite">{reply}</p>}

            {phase === "end" && ending && (
              <Result
                slug="elevator"
                eyebrow="Floor 12 · Ending"
                title={ending.title}
                stat={{ value: String(Math.round(awk)), label: "awkwardness" }}
                onReplay={enter}
                replayLabel="Ride again"
                share={`Doodad · Elevator: I got the ending “${ending.title}” (${found.length}/${ALL_ENDINGS.length} found).`}
              >
                <p className="elv-text">{ending.text}</p>
                <div className="elv-found">
                  <p className="mono">Endings found {found.length} of {ALL_ENDINGS.length}</p>
                  <ul>
                    {ALL_ENDINGS.map((id) => (
                      <li key={id} className={`${found.includes(id) ? "is-found" : ""} ${id === ending.id ? "is-now" : ""}`}>
                        {found.includes(id) ? TITLES[id] : "???"}
                      </li>
                    ))}
                  </ul>
                  {unfound && <p className="elv-hint mono">Hint for one you haven't found: {HINTS[unfound]}</p>}
                </div>
              </Result>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
