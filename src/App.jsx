import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { AnimatePresence } from "framer-motion";
import Hangar from "./scenes/Hangar.jsx";
import Realm from "./scenes/Realm.jsx";
import Shelf from "./scenes/Shelf.jsx";
import { REALMS } from "./config.js";
import { DiscoveryProvider } from "./state/discovery.jsx";
import { readLink } from "./lib/shareLink.js";
import { launchFrames } from "./lib/launchFrames.js";
import { prefersReducedMotion } from "./hooks/useViewport.js";

// three.js loads on its own, after the hangar is on screen
const loadFlight = () => import("./scenes/Flight.jsx");
const Flight = lazy(loadFlight);

export default function App() {
  const [link, setLink] = useState(() => readLink(window.location.search)); // a shared view opens directly in its realm
  const [place, setPlace] = useState(link?.realm ?? "hangar"); // "hangar" | "shelf" | "men" | "women" | "shared"
  const [flight, setFlight] = useState(null); // { to, launch }
  const [home, setHome] = useState("hangar"); // where the shelf's back button leads
  const [toShelf, setToShelf] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => { Object.keys(REALMS).forEach(launchFrames); loadFlight(); import("./gl/space.js").then((m) => m.warmUp()); }, 250);
    return () => clearTimeout(t);
  }, []);

  const flyTo = useCallback((to, launch) => setFlight((f) => f ?? { to, launch }), []);
  const arrive = useCallback(() => setPlace((p) => flight?.to ?? p), [flight]);
  const done = useCallback(() => setFlight(null), []);
  const walkToShelf = () => { setToShelf(true); setTimeout(() => { setHome("hangar"); setPlace("shelf"); setToShelf(false); }, prefersReducedMotion() ? 0 : 380); };
  const inRealm = place in REALMS;
  useEffect(() => { if (link && place !== link.realm) { setLink(null); window.history.replaceState(null, "", window.location.pathname); } }, [link, place]); // leaving the shared realm ends the shared view

  return (
    <DiscoveryProvider link={link} atHangar={place === "hangar"}>
      <div className="absolute inset-0" inert={!!flight}>
        <AnimatePresence>
          {place === "hangar" && <Hangar key="hangar" boarding={flight?.to} toShelf={toShelf} onBoard={(r) => flyTo(r, true)} onShelf={walkToShelf} />}
          {place === "shelf" && <Shelf key="shelf" backLabel={home === "hangar" ? "Return to hangar" : `Back to ${REALMS[home].label}`} onBack={() => setPlace(home)} />}
        </AnimatePresence>
        {inRealm && <Realm realm={place} link={link} onSwitch={(r) => flyTo(r, false)} onHangar={() => setPlace("hangar")} onShelf={() => { setHome(place); setPlace("shelf"); }} />}
      </div>
      {flight && <Suspense fallback={null}><Flight key={flight.to} to={flight.to} launch={flight.launch} onArrive={arrive} onDone={done} /></Suspense>}
    </DiscoveryProvider>
  );
}
