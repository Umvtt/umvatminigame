import { useEffect, useRef, useState } from "react";
import { useLocalStorage } from "../../hooks/useLocalStorage";

type Flags = Record<string, boolean>;
type Choice = {
  text: string;
  reply: string | ((f: Flags) => string);
  awk: number | ((f: Flags) => number);
  set?: string;
};
type Beat = { floor: number; scene: string; choices: Choice[] };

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

const clampAwk = (v: number) => Math.max(0, Math.min(100, v));

export default function Elevator() {
  const [found, setFound] = useLocalStorage<string[]>("elevator:endings", []);
  const [phase, setPhase] = useState<"lobby" | "beat" | "reply" | "end">("lobby");
  const [beat, setBeat] = useState(0);
  const [floor, setFloor] = useState(1);
  const [awk, setAwk] = useState(START_AWK);
  const [flags, setFlags] = useState<Flags>({});
  const [reply, setReply] = useState("");
  const [left, setLeft] = useState(BEAT_SECONDS);
  const [ending, setEnding] = useState<Ending | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const firstChoice = useRef<HTMLButtonElement>(null);

  // floor counter rolls up between beats
  const rideTo = (target: number, then: () => void) => {
    window.clearInterval(timer.current);
    timer.current = window.setInterval(() => {
      setFloor((f) => {
        if (f >= target) {
          window.clearInterval(timer.current);
          window.setTimeout(then, 250);
          return f;
        }
        return f + 1;
      });
    }, 420);
  };

  const enter = () => {
    setAwk(START_AWK);
    setFlags({});
    setFloor(1);
    setBeat(0);
    setEnding(null);
    setPhase("reply");
    setReply("Floor 1. You step in.");
    rideTo(BEATS[0].floor, () => openBeat(0));
  };

  const openBeat = (b: number) => {
    setBeat(b);
    setLeft(BEAT_SECONDS);
    setPhase("beat");
  };

  const choose = (c: Choice) => {
    const f = c.set ? { ...flags, [c.set]: true } : flags;
    const d = typeof c.awk === "function" ? c.awk(f) : c.awk;
    const nextAwk = clampAwk(awk + d);
    setFlags(f);
    setAwk(nextAwk);
    setReply(typeof c.reply === "function" ? c.reply(f) : c.reply);
    setPhase("reply");
    const nb = beat + 1;
    window.setTimeout(() => {
      if (nb < BEATS.length) rideTo(BEATS[nb].floor, () => openBeat(nb));
      else
        rideTo(12, () => {
          const e = endingFor(nextAwk, f);
          setEnding(e);
          if (!found.includes(e.id)) setFound([...found, e.id]);
          setPhase("end");
        });
    }, 2600);
  };

  // the silence timer
  useEffect(() => {
    if (phase !== "beat") return;
    firstChoice.current?.focus({ preventScroll: true });
    const id = window.setInterval(() => setLeft((s) => Math.max(0, s - 0.1)), 100);
    return () => window.clearInterval(id);
  }, [phase, beat]);
  useEffect(() => {
    if (phase === "beat" && left <= 0) choose(SILENCE);
  }, [left, phase]);
  useEffect(() => () => window.clearInterval(timer.current), []);

  const b = BEATS[beat];

  return (
    <div className="elv">
      <div className="elv-panel">
        <div className="elv-floor mono" aria-label={`Floor ${floor}`}>
          <span className="elv-arrow" aria-hidden>{phase === "end" || phase === "lobby" ? "■" : "▲"}</span>
          <span key={floor} className="elv-num">{String(floor).padStart(2, "0")}</span>
        </div>
        <div className="elv-meter">
          <div className="mono elv-meter-label"><span>Awkwardness</span><span>{Math.round(awk)}</span></div>
          <div className="elv-meter-track" aria-hidden><i style={{ transform: `scaleX(${awk / 100})` }} /></div>
        </div>
      </div>

      <div className="elv-body">
        {phase === "lobby" && (
          <>
            <p className="elv-scene">You're in a lobby. The elevator arrives with a soft ding. Someone is already inside.</p>
            <button type="button" className="button" onClick={enter}>Step in <span className="arrow" aria-hidden>→</span></button>
          </>
        )}

        {phase === "beat" && (
          <>
            <p key={`s${beat}`} className="elv-scene">{b.scene}</p>
            <div className="elv-choices">
              {b.choices.map((c, k) => (
                <button key={k} ref={k === 0 ? firstChoice : undefined} type="button" className="elv-choice" onClick={() => choose(c)}>
                  <span className="mono">{String.fromCharCode(65 + k)}</span> {c.text}
                </button>
              ))}
            </div>
            <div className="elv-silence" aria-hidden><i style={{ transform: `scaleX(${left / BEAT_SECONDS})` }} /></div>
            <p className="mono elv-hint">Silence in {Math.ceil(left)}s</p>
          </>
        )}

        {phase === "reply" && <p key={reply} className="elv-scene elv-reply">{reply}</p>}

        {phase === "end" && ending && (
          <>
            <p className="eyebrow mono">Floor 12 · Ending</p>
            <h2 className="elv-ending">{ending.title}</h2>
            <p className="elv-scene">{ending.text}</p>
            <div className="elv-found mono">
              <span>Endings found {found.length} / {ALL_ENDINGS.length}</span>
              <ul>
                {ALL_ENDINGS.map((id) => (
                  <li key={id} className={found.includes(id) ? "is-found" : ""}>{found.includes(id) ? TITLES[id] : "???"}</li>
                ))}
              </ul>
            </div>
            <button type="button" className="button" onClick={enter}>Ride again <span className="arrow" aria-hidden>→</span></button>
          </>
        )}
      </div>
    </div>
  );
}
