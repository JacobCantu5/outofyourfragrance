import { useEffect, useRef } from "react";
import { getWarp } from "../gl/space.js";
import { useViewport } from "../hooks/useViewport.js";

/** Shows the shared hyperspace scene for as long as a flight lasts. */
export default function WarpField({ colors, drive }) {
  const host = useRef(null), { width, height } = useViewport();
  useEffect(() => { const warp = getWarp(); warp.setSize(width, height); }, [width, height]);
  useEffect(() => {
    const warp = getWarp(); let frame, last = performance.now();
    warp.setColors(colors); warp.draw(drive.current, 0); host.current.append(warp.canvas);
    const tick = (now) => { warp.draw(drive.current, Math.max(0, now - last) / 1000); last = now; frame = requestAnimationFrame(tick); };
    frame = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(frame); warp.canvas.remove(); };
  }, [colors, drive]);
  return <div ref={host} className="absolute inset-0" />;
}
