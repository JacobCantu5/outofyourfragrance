import { useId } from "react";

const initials = (brand) => brand.split(/[\s&]+/).filter((w) => /^[A-Za-zÀ-ÿ0-9]/.test(w)).map((w) => w[0]).join("").slice(0, 3).toUpperCase();

/** Glass bottle drawn in SVG, tinted by the fragrance's dominant note. Used when a photo is missing. */
export default function BottleFallback({ brand, color }) {
  const id = useId();
  return (
    <svg viewBox="0 0 100 150" className="h-full w-full" aria-hidden="true" data-fallback>
      <defs>
        <linearGradient id={`${id}g`} x1="0" x2="1"><stop offset="0" stopColor="#fff" stopOpacity=".55" /><stop offset=".22" stopColor="#fff" stopOpacity=".12" /><stop offset=".8" stopColor="#fff" stopOpacity=".08" /><stop offset="1" stopColor="#fff" stopOpacity=".4" /></linearGradient>
        <linearGradient id={`${id}j`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".5" /><stop offset="1" stopColor={color} stopOpacity=".92" /></linearGradient>
        <linearGradient id={`${id}c`} x1="0" x2="1"><stop offset="0" stopColor="#3b424d" /><stop offset=".35" stopColor="#e8edf2" /><stop offset="1" stopColor="#49505b" /></linearGradient>
      </defs>
      <rect x="34" y="3" width="32" height="28" rx="4" fill={`url(#${id}c)`} />
      <rect x="40" y="31" width="20" height="9" fill="#aab3bd" />
      <rect x="9" y="39" width="82" height="107" rx="13" fill="#dfeaf3" fillOpacity=".16" stroke="#fff" strokeOpacity=".6" strokeWidth="1.6" />
      <path d="M16 62h68v68a9 9 0 0 1-9 9H25a9 9 0 0 1-9-9z" fill={`url(#${id}j)`} />
      <rect x="9" y="39" width="82" height="107" rx="13" fill={`url(#${id}g)`} />
      <rect x="25" y="80" width="50" height="34" rx="3" fill="#fff" fillOpacity=".9" />
      <text x="50" y="103" textAnchor="middle" fontSize="18" fontWeight="650" fill="#1b2028" fontFamily="Hanken Grotesk Variable, sans-serif">{initials(brand)}</text>
    </svg>
  );
}
