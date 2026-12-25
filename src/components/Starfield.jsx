import { useEffect, useRef } from "react";

/** Still star canvas. Drawn once per size and realm, so it costs nothing per frame. */
export default function Starfield({ width, height, realm }) {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current, dpr = Math.min(2, window.devicePixelRatio || 1), g = c.getContext("2d");
    c.width = width * dpr; c.height = height * dpr; g.scale(dpr, dpr);
    let seed = realm === "men" ? 11 : 47;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const tints = realm === "men" ? ["#fff", "#cfeeff", "#8fd8f5"] : ["#fff", "#ffe6cc", "#f2b7a4"];
    for (let i = 0, n = Math.round((width * height) / 4200); i < n; i++) {
      const x = rnd() * width, y = rnd() * height, m = rnd() ** 5, r = 0.4 + m * 1.5;
      g.globalAlpha = 0.2 + rnd() * 0.65; g.fillStyle = tints[Math.floor(rnd() * 3)];
      if (m > 0.55) { const h = g.createRadialGradient(x, y, 0, x, y, r * 5); h.addColorStop(0, g.fillStyle); h.addColorStop(1, "transparent"); g.save(); g.globalAlpha *= 0.4; g.fillStyle = h; g.fillRect(x - r * 5, y - r * 5, r * 10, r * 10); g.restore(); }
      g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    }
  }, [width, height, realm]);
  return <canvas ref={ref} className="absolute inset-0" style={{ width, height }} aria-hidden="true" />;
}
