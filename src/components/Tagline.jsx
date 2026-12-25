/** One line under the lit name on the hangar wall. It belongs to the room, so it moves with the picture. On very low screens the gap under the name is too thin, so it sits above. */
export default function Tagline({ short }) {
  return (
    <p data-tagline className="pointer-events-none absolute left-1/2 m-0 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap font-semibold leading-none text-white"
      style={{ top: short ? "27.9%" : "35.7%", fontSize: short ? 13 : "clamp(14px, calc(max(100vh, 56.25vw) * 0.0195), 26px)", textShadow: "0 1px 5px rgb(0 0 0 / 0.85), 0 0 2px rgb(0 0 0 / 0.8)" }}>
      Pick three notes. Find your scent.
    </p>
  );
}
