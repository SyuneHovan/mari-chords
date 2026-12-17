import { useEffect, useRef } from 'react';

// Soft coloured blobs that drift on their own and lean towards the pointer.
export default function Background({ hue }) {
  const ref = useRef(null);

  useEffect(() => {
    let frame;
    const move = (e) => {
      const x = (e.clientX / window.innerWidth - 0.5) * 2;
      const y = (e.clientY / window.innerHeight - 0.5) * 2;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        ref.current?.style.setProperty('--px', x.toFixed(3));
        ref.current?.style.setProperty('--py', y.toFixed(3));
      });
    };
    window.addEventListener('pointermove', move);
    return () => { window.removeEventListener('pointermove', move); cancelAnimationFrame(frame); };
  }, []);

  return (
    <div className="bg" ref={ref} style={{ '--hue': hue }} aria-hidden="true">
      <span className="blob b1" />
      <span className="blob b2" />
      <span className="blob b3" />
      <span className="grain" />
    </div>
  );
}
