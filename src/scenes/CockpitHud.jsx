import { forwardRef } from "react";

/** Canopy struts, dashboard edge and thin guide lines, seen from the pilot's seat. */
const CockpitHud = forwardRef(function CockpitHud({ label }, ref) {
  return (
    <div ref={ref} className="pointer-events-none absolute -inset-[5%]" style={{ willChange: "transform, opacity" }} aria-hidden="true">
      <svg viewBox="0 0 1600 900" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        <defs>
          <linearGradient id="strut" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0a0d13" /><stop offset="1" stopColor="#1a2029" /></linearGradient>
          <linearGradient id="dash" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1d242e" /><stop offset=".25" stopColor="#0c1016" /><stop offset="1" stopColor="#05070a" /></linearGradient>
        </defs>
        <path d="M0 0H1600V60C1300 22 1100 14 800 14S300 22 0 60Z" fill="url(#strut)" />
        <path d="M0 0H70L250 760 150 900H0Z" fill="url(#strut)" /><path d="M1600 0H1530L1350 760 1450 900H1600Z" fill="url(#strut)" />
        <path d="M70 0 250 760M1530 0 1350 760" stroke="var(--accent)" strokeOpacity=".55" strokeWidth="2" fill="none" />
        <path d="M100 900C330 742 560 716 800 716S1270 742 1500 900Z" fill="url(#dash)" />
        <path d="M232 800C420 734 600 716 800 716S1180 734 1368 800" stroke="var(--accent)" strokeOpacity=".7" strokeWidth="2.5" fill="none" />
      </svg>
      <svg viewBox="-400 -225 800 450" className="absolute inset-0 h-full w-full">
        <g fill="none" stroke="var(--accent)" strokeWidth="1" strokeOpacity=".55">
          <path d="M-64 -36V-48H-46M64 -36V-48H46M-64 36V48H-46M64 36V48H46" /><circle r="3" />
          <path d="M-150 0H-96M96 0H150" strokeOpacity=".35" />
          {[-60, -30, 30, 60].map((y) => <path key={y} d={`M-150 ${y}h16M134 ${y}h16`} strokeOpacity=".3" />)}
        </g>
      </svg>
      <p className="absolute inset-x-0 bottom-[11.5%] m-0 text-center text-[17px] font-medium text-[var(--accent2)]">{label}</p>
    </div>
  );
});
export default CockpitHud;
