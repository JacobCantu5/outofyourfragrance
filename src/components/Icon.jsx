// One small set of line icons, all on a 20 x 20 grid.
const P = {
  back: "M12 4 6 10l6 6", close: "M5 5l10 10M15 5 5 15", ban: "M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14M5.2 5.2l9.6 9.6", compare: "M7 6a4 4 0 1 0 0 8 4 4 0 0 0 0-8M13 6a4 4 0 1 1 0 8 4 4 0 0 1 0-8",
  heart: "M10 16.5S3.5 12.6 3.5 8A3.5 3.5 0 0 1 10 6.2 3.5 3.5 0 0 1 16.5 8c0 4.6-6.500 8.500-6.500 8.500Z", star: "m10 3 2.100 4.600 5 .6-3.700 3.400 1 4.900L10 14l-4.400 2.500 1-4.900L2.900 8.200l5-.6Z", bottle: "M8 3h4v3.500H8zM6 6.500h8a1.500 1.500 0 0 1 1.500 1.500v7.500A1.500 1.500 0 0 1 14 17H6a1.500 1.500 0 0 1-1.500-1.500V8A1.500 1.500 0 0 1 6 6.500ZM4.500 11h11",
  list: "M4 5.500h12M4 10h12M4 14.500h7", target: "M10 3v3M10 14v3M3 10h3M14 10h3M10 7.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5", next: "m8 4 6 6-6 6", check: "m4.500 10.500 3.500 3.500 7.500-8",
  share: "M10 12.500V3M6.500 6.200 10 2.800l3.500 3.400M5.500 9.500H4.500v7.500h11V9.500h-1",
  orbit: "M8.200 7.200h3.600v6H8.200zM9 7V5h2v2M3.200 13.400C.8 11.200 4 8 10 7.800M16.800 6.900c2.600 2.200-.800 6-6.800 7.500-2.600.500-5 .400-6.300-.500",
  search: "M8.8 3.5a5.3 5.3 0 1 0 0 10.600 5.300 5.300 0 0 0 0-10.600M12.800 12.800l4 4",
  mix: "M4 6h7M15 6h1M4 14h1M9 14h7M13 4v4M7 12v4", links: "M5 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4M15 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4M7 11l1.500-.700M10.500 9.500 13 8.500",
};
export default function Icon({ name, size = 18, fill = false }) {
  return <svg viewBox="0 0 20 20" width={size} height={size} fill={fill ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0"><path d={P[name]} /></svg>;
}
