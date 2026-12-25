import { useState } from "react";

/** Round note photo, or a radial-gradient badge when the file is missing. */
export default function NotePhoto({ note, className = "" }) {
  const [failed, setFailed] = useState(false);
  return failed
    ? <span className={`badge-fallback block h-full w-full rounded-full ${className}`} style={{ "--sun": note.color }} data-fallback />
    : <img src={note.image} alt="" draggable="false" onError={() => setFailed(true)} className={`block h-full w-full rounded-full object-cover ${className}`} />;
}
