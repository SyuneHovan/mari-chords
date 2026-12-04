// A row of the chords already used in the song, for adding one with a tap.
const ChordPalette = ({ chords = [], selected = [], onPick, onClear, onDone }) => (
  <div className="chord-palette" onClick={(e) => e.stopPropagation()}>
    <div className="catScrollButtonBox">
      {chords.map((c) => (
        <button key={c} type="button" className={`small ${selected.includes(c) ? "active" : ""}`} onClick={() => onPick(c)}>
          {c}
        </button>
      ))}
      {onClear && (
        <button type="button" className="small bg-terracotta" onClick={onClear}>
          ջնջել
        </button>
      )}
      {onDone && (
        <button type="button" className="small bg-sage" onClick={onDone}>
          ✓
        </button>
      )}
    </div>
  </div>
);

export default ChordPalette;
