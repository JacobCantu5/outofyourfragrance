import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { AnimatePresence } from "framer-motion";
import Hangar from "./scenes/Hangar.jsx";
import Realm from "./scenes/Realm.jsx";
import Shelf from "./scenes/Shelf.jsx";
import { REALMS, SIMILAR } from "./config.js";
import { DiscoveryProvider } from "./state/discovery.jsx";
import { readLike, readLink } from "./lib/shareLink.js";
import { launchFrames } from "./lib/launchFrames.js";
import { prefersReducedMotion } from "./hooks/useViewport.js";

// three.js loads on its own, after the hangar is on screen
const loadFlight = () => import("./scenes/Flight.jsx");
const Flight = lazy(loadFlight);
// the map around one perfume loads only for those who go there
const loadSimilar = () => import("./scenes/Similar.jsx"), Similar = lazy(loadSimilar);
const labelOf = (place) => (REALMS[place] ?? SIMILAR).label;

export default function App() {
  const [link, setLink] = useState(() => readLink(window.location.search)); // a shared view opens directly in its realm
  const [like, setLike] = useState(() => (link ? null : readLike(window.location.search))), [seed, setSeed] = useState(like?.id ?? null); // the perfume to start from
  const [place, setPlace] = useState(link?.realm ?? (like ? "similar" : "hangar")); // "hangar" | "shelf" | "men" | "women" | "shared" | "similar"
  const [flight, setFlight] = useState(null); // { to, launch }
  const [home, setHome] = useState("hangar"); // where the shelf's back button leads
  const [toShelf, setToShelf] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => { Object.keys(REALMS).forEach(launchFrames); loadFlight(); import("./gl/space.js").then((m) => m.warmUp()); }, 250);
    return () => clearTimeout(t);
  }, []);

  const flyTo = useCallback((to, launch) => { if (to === "similar") loadSimilar(); setFlight((f) => f ?? { to, launch }); }, []);
  const openShelf = () => { setHome(place); setPlace("shelf"); };
  const arrive = useCallback(() => setPlace((p) => flight?.to ?? p), [flight]);
  const done = useCallback(() => setFlight(null), []);
  const walkToShelf = () => { setToShelf(true); setTimeout(() => { setHome("hangar"); setPlace("shelf"); setToShelf(false); }, prefersReducedMotion() ? 0 : 380); };
  const inRealm = place in REALMS;
  useEffect(() => { if (link && place !== link.realm) { setLink(null); window.history.replaceState(null, "", window.location.pathname); } }, [link, place]); // leaving the shared realm ends the shared view

  useEffect(() => { if (like && place !== "similar") setLike(null); }, [like, place]); // the same for a shared perfume map

  return (
    <DiscoveryProvider link={link} atHangar={place === "hangar"}>
      <div className="absolute inset-0" inert={!!flight}>
        <AnimatePresence>
          {place === "hangar" && <Hangar key="hangar" boarding={flight?.to} toShelf={toShelf} onBoard={(r) => flyTo(r, true)} onShelf={walkToShelf} onSimilar={() => flyTo("similar", true)} />}
          {place === "shelf" && <Shelf key="shelf" backLabel={home === "hangar" ? "Return to hangar" : `Back to ${labelOf(home)}`} onBack={() => setPlace(home)} />}
        </AnimatePresence>
        {inRealm && <Realm realm={place} link={link} onSwitch={(r) => flyTo(r, false)} onHangar={() => setPlace("hangar")} onShelf={openShelf} onSimilar={() => flyTo("similar", false)} onFindSimilar={(id) => { setSeed(id); flyTo("similar", false); }} />}
        {place === "similar" && <Suspense fallback={<div className="realm" data-realm="similar" />}><Similar arrived={!flight} seed={seed} setSeed={setSeed} link={like} onSwitch={(r) => flyTo(r, false)} onHangar={() => setPlace("hangar")} onShelf={openShelf} /></Suspense>}
      </div>
      {flight && <Suspense fallback={null}><Flight key={flight.to} to={flight.to} launch={flight.launch} onArrive={arrive} onDone={done} /></Suspense>}
    </DiscoveryProvider>
  );
}
