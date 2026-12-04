import { fingering } from '../lib/guitar';

// A small guitar chord chart: six strings, five frets, dots where fingers go.
export const ChordDiagram = ({ chord }) => {
  const f = fingering(chord);
  if (!f) return <p className="diagram-none">Այս ակորդի դիրքը չգիտեմ</p>;
  const played = f.frets.filter((x) => x > 0);
  const low = played.length ? Math.min(...played) : 1;
  const start = Math.max(...f.frets) <= 4 ? 1 : low;
  const x = (s) => 20 + s * 20;
  const y = (fret) => 30 + (fret - start) * 24 + 12;
  return (
    <figure className="diagram">
      <svg viewBox="0 0 140 160" width="140" height="160" role="img" aria-label={`${chord} ակորդի դիրքը`}>
        {start === 1 ? <rect x="20" y="27" width="100" height="4" fill="#FEF1DE" /> : (
          <text x="4" y="47" fill="#FEF1DE" fontSize="12">{start}</text>
        )}
        {[0, 1, 2, 3, 4, 5].map((i) => <line key={'f' + i} x1="20" x2="120" y1={30 + i * 24} y2={30 + i * 24} stroke="#FEF1DE" strokeOpacity=".5" />)}
        {[0, 1, 2, 3, 4, 5].map((s) => <line key={'s' + s} x1={x(s)} x2={x(s)} y1="30" y2="150" stroke="#FEF1DE" strokeOpacity=".8" />)}
        {f.frets.map((fret, s) =>
          fret < 0 ? (
            <text key={s} x={x(s)} y="20" fill="#FEF1DE" fontSize="13" textAnchor="middle">×</text>
          ) : fret === 0 ? (
            <circle key={s} cx={x(s)} cy="15" r="5" fill="none" stroke="#FEF1DE" strokeWidth="1.5" />
          ) : (
            <circle key={s} cx={x(s)} cy={y(fret)} r="7.5" fill="#D9946F" />
          )
        )}
      </svg>
      {f.approx && <figcaption>մօտաւոր</figcaption>}
    </figure>
  );
};
