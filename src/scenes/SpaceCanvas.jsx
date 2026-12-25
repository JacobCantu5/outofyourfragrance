import { useEffect, useRef, useState } from "react";
import Starfield from "../components/Starfield.jsx";
import { prefersReducedMotion } from "../hooks/useViewport.js";

/** The 3D backdrop. If 3D is not available, the still starfield stays instead. */
export default function SpaceCanvas({ width, height, realm, suns, cam }) {
  const host = useRef(null), space = useRef(null), first = useRef(true);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let off = false; const still = prefersReducedMotion(), box = host.current;
    import("../gl/space.js").then(({ getBackdrop }) => {
      const s = getBackdrop(); if (off || !s) return;
      space.current = s; first.current = true; box.append(s.canvas); s.start(cam.current, still); setReady(true);
    }).catch(() => {});
    const move = (e) => !still && space.current?.point(e.clientX / window.innerWidth - 0.5, e.clientY / window.innerHeight - 0.5);
    window.addEventListener("pointermove", move);
    return () => { off = true; window.removeEventListener("pointermove", move); space.current?.stop(); space.current?.canvas.remove(); space.current = null; setReady(false); };
  }, [cam]);
  useEffect(() => { space.current?.setSize(width, height); }, [width, height, ready]);
  useEffect(() => { space.current?.setRealm(realm, first.current); if (ready) first.current = false; }, [realm, ready]);
  useEffect(() => { if (space.current) space.current.input.suns = suns; }, [suns, ready]);
  return (
    <>
      {!ready && <Starfield width={width} height={height} realm={realm} />}
      <div ref={host} data-space={ready ? "3d" : "flat"} className="pointer-events-none absolute inset-0 transition-opacity duration-700" style={{ opacity: ready ? 1 : 0 }} aria-hidden="true" />
    </>
  );
}
