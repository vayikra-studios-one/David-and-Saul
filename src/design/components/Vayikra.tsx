/**
 * VAYIKRa. In a Torah scroll the first word of Leviticus, Vayikra (ויקרא, "And He called"), ends
 * with a small aleph: by tradition Moses, in humility, wrote it smaller. So the app writes the name
 * in capitals with a small lowercase "a" at the end, sitting on the same line as the capitals:
 * VAYIKRa, and VAYIKRa MEDIA. In plain text that is simply "VAYIKRa"; these components keep the "a"
 * lowercase where the surrounding text is set in capitals by CSS (global.css .vayikra-a).
 */
import { Fragment } from 'react';

export function Vayikra() {
  return (
    <span className="vayikra-word">
      VAYIKR<span className="vayikra-a">a</span>
    </span>
  );
}

/** Text with every VAYIKRa in it kept as VAYIKRa, even where CSS sets the text in capitals. */
export function WithVayikra({ text }: { text: string }) {
  const parts = text.split(/(VAYIKRa|Vayikra)/);
  if (parts.length === 1) return <>{text}</>;
  return (
    <>
      {parts.map((p, i) => (p === 'VAYIKRa' || p === 'Vayikra' ? <Vayikra key={i} /> : <Fragment key={i}>{p}</Fragment>))}
    </>
  );
}
