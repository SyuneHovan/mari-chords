import { ALL } from '../questions.js';
import { sounds } from '../sound.js';

const TITLE = 'Հարցախաղ';

function tilt(e) {
  const card = e.currentTarget;
  const r = card.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width;
  const y = (e.clientY - r.top) / r.height;
  card.style.setProperty('--rx', `${(0.5 - y) * 14}deg`);
  card.style.setProperty('--ry', `${(x - 0.5) * 14}deg`);
  card.style.setProperty('--mx', `${x * 100}%`);
  card.style.setProperty('--my', `${y * 100}%`);
}

function untilt(e) {
  e.currentTarget.style.setProperty('--rx', '0deg');
  e.currentTarget.style.setProperty('--ry', '0deg');
}

function Toggle({ label, icon, on, onChange }) {
  return (
    <button className={`toggle ${on ? 'on' : ''}`} onClick={() => onChange(!on)} aria-pressed={on}>
      <span className="toggle-icon">{icon}</span>
      {label}
      <span className="switch"><span /></span>
    </button>
  );
}

export default function Home({ onStart, best, settings, setSettings, play }) {
  return (
    <section className="home">
      <header className="hero">
        <p className="eyebrow">✨ Ստուգիր գիտելիքներդ՝ խաղալով</p>
        <h1 className="title" aria-label={TITLE}>
          {[...TITLE].map((ch, i) => (
            <span key={i} style={{ '--i': i }} aria-hidden="true">{ch}</span>
          ))}
        </h1>
        <p className="lead">Ընտրիր թեման, պատասխանիր արագ, հաւաքիր միաւորներ եւ շարքեր 🔥</p>
      </header>

      <div className="settings">
        <Toggle label="Ժամաչափ" icon="⏱️" on={settings.timer} onChange={(timer) => { setSettings({ ...settings, timer }); play('click'); }} />
        <Toggle label="Ձայն" icon="🔊" on={settings.sound} onChange={(sound) => { setSettings({ ...settings, sound }); if (sound) sounds.click(); }} />
      </div>

      <div className="cards">
        {ALL.map((cat, i) => {
          const record = best[cat.id];
          return (
            <button
              key={cat.id}
              className="card"
              style={{ '--hue': cat.hue, '--i': i }}
              onPointerMove={tilt}
              onPointerLeave={untilt}
              onClick={() => { play('click'); onStart(cat); }}
            >
              <span className="card-shine" />
              <span className="card-emoji">{cat.emoji}</span>
              <span className="card-title">{cat.title}</span>
              <span className="card-blurb">{cat.blurb}</span>
              <span className="card-foot">
                <span className="chip">8 հարց</span>
                {record && <span className="chip chip-best">🏆 {record.score}</span>}
                <span className="card-go">→</span>
              </span>
            </button>
          );
        })}
      </div>

      <p className="hint">Ստեղներ՝ <kbd>1</kbd>–<kbd>4</kbd> պատասխանի համար, <kbd>Enter</kbd>՝ յաջորդ հարցին</p>
    </section>
  );
}
