import { DIAL } from "../lib/stage.js";
import { useDiscovery } from "../state/discovery.jsx";

const SEASON = { spring: ["Spring", 0, "#9be8a4"], summer: ["Summer", 90, "#ffd55e"], autumn: ["Autumn", 180, "#ff9a58"], winter: ["Winter", 270, "#a5d4ff"] };
const polar = (r, deg) => { const a = ((deg - 90) * Math.PI) / 180; return [r * Math.cos(a), r * Math.sin(a)]; };
const arc = (r, a, b) => { const [x0, y0] = polar(r, a), [x1, y1] = polar(r, b); return `M${x0} ${y0}A${r} ${r} 0 0 1 ${x1} ${y1}`; };
const star = (r) => Array.from({ length: 8 }, (_, i) => polar(i % 2 ? r * 0.27 : r, i * 45).join(" ")).join("L");
const press = (fn) => ({ role: "button", tabIndex: 0, onClick: fn, onKeyDown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fn(); } } });

/** The astrolabe: four season stars, sun and moon, and Surprise me at its heart. Click a star to lock it, again to free it. */
export default function StarDial({ onSurprise, inline }) {
  const { sky, setSky } = useDiscovery(), turn = sky.season ? SEASON[sky.season][1] : 0;
  const pick = (k, v) => setSky((s) => ({ ...s, [k]: s[k] === v ? null : v }));
  return (
    <div data-ui className={inline ? "dial" : "dial absolute z-20"} style={{ width: DIAL.size, height: DIAL.size, ...(inline ? {} : { right: DIAL.margin, bottom: DIAL.margin }) }}>
      <svg viewBox="-112 -112 224 224" width={DIAL.size} height={DIAL.size} role="group" aria-label="Season and time of day">
        <defs><radialGradient id="dial-glass"><stop offset="0" stopColor="#1a2350" stopOpacity=".95" /><stop offset=".72" stopColor="#0a0e28" stopOpacity=".9" /><stop offset="1" stopColor="#0a0e28" stopOpacity=".62" /></radialGradient></defs>
        <circle r="110" fill="url(#dial-glass)" stroke="var(--line)" strokeWidth="1.2" />
        {/* the graduated ring turns so its pointer meets the locked season */}
        <g style={{ transform: `rotate(${turn}deg)`, transition: "transform .8s cubic-bezier(.3,1.3,.5,1)" }}>
          <circle r="54" fill="none" stroke="var(--accent)" strokeOpacity=".5" />
          {Array.from({ length: 72 }, (_, i) => { const [x0, y0] = polar(54, i * 5), [x1, y1] = polar(i % 18 ? (i % 6 ? 56.5 : 59) : 61, i * 5); return <path key={i} d={`M${x0} ${y0}L${x1} ${y1}`} stroke="var(--accent)" strokeOpacity={i % 6 ? 0.35 : 0.75} />; })}
          <path d="M0 -66L4.500 -54H-4.500Z" fill="var(--accent)" opacity={sky.season ? 1 : 0} style={{ transition: "opacity .4s" }} />
        </g>
        {Object.entries(SEASON).map(([id, [label, deg, color]]) => {
          const on = sky.season === id, [x, y] = polar(85, deg), side = deg % 180 !== 0;
          return (
            <g key={id} {...press(() => pick("season", id))} aria-pressed={on} aria-label={label} className={`dial-star ${on ? "is-on" : ""}`} style={{ "--s": color }}>
              <circle cx={x} cy={y} r="22" fill="transparent" />
              {on && <path d={`M${x} ${y}L${polar(62, deg).join(" ")}`} stroke={color} strokeWidth="1.4" strokeDasharray="2 3" />}
              <path transform={`translate(${x} ${side ? y - 6 : y + (deg ? -4 : 1)})`} d={`M${star(on ? 13 : 9.500)}Z`} className="dial-point" />
              <text x={x} y={side ? y + 17 : y + (deg ? 18 : -13)} textAnchor="middle" className="dial-text">{label}</text>
            </g>
          );
        })}
        {[["day", 182, 358, "Day", "#ffd97a"], ["night", 2, 178, "Night", "#b9c4ff"]].map(([id, a, b, label, color]) => {
          const on = sky.time === id, [x] = polar(44, id === "day" ? 270 : 90);
          return (
            <g key={id} {...press(() => pick("time", id))} aria-pressed={on} aria-label={label} className={`dial-time ${on ? "is-on" : ""}`} style={{ "--s": color }}>
              <path d={arc(44, a, b)} fill="none" strokeWidth="17" className="dial-arc" />
              <g transform={`translate(${x} 0)`} className="dial-sky">{id === "day" ? <><circle r="4.200" />{[0, 45, 90, 135, 180, 225, 270, 315].map((d) => <path key={d} d={`M${polar(6.200, d).join(" ")}L${polar(8.600, d).join(" ")}`} strokeWidth="1.500" strokeLinecap="round" />)}</> : <path d="M3 -6.500A7 7 0 1 0 6.500 3.200A5.600 5.600 0 0 1 3 -6.500Z" />}</g>
            </g>
          );
        })}
        <g {...press(onSurprise)} aria-label="Surprise me" className="dial-heart">
          <circle r="33" /><text y="-3" textAnchor="middle">Surprise</text><text y="12" textAnchor="middle">me</text>
        </g>
      </svg>
    </div>
  );
}
