import { useEffect, useRef, useState } from 'react';

function useCountUp(target, ms = 1400) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    let frame;
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / ms);
      setValue(Math.round(target * (1 - Math.pow(1 - t, 3))));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, ms]);
  return value;
}

function Confetti({ burst }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!burst) return;
    const canvas = ref.current;
    const g = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);
    const colors = ['#7c5cff', '#ff6b9d', '#ffc857', '#2ec4b6', '#4d96ff', '#ff8c42'];
    const parts = [];
    const shoot = (x, dir) => {
      for (let i = 0; i < 90; i++) {
        const angle = -Math.PI / 2 + dir * (Math.random() * 0.9 + 0.1);
        const speed = 9 + Math.random() * 9;
        parts.push({
          x, y: window.innerHeight + 10,
          vx: Math.cos(angle) * speed * 0.7, vy: Math.sin(angle) * speed * 1.4,
          size: 6 + Math.random() * 6, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3,
          color: colors[(Math.random() * colors.length) | 0], shape: Math.random() < 0.3 ? 'circle' : 'rect', life: 0,
        });
      }
    };
    shoot(window.innerWidth * 0.1, 1);
    shoot(window.innerWidth * 0.9, -1);
    const later = setTimeout(() => { shoot(window.innerWidth * 0.3, 0.5); shoot(window.innerWidth * 0.7, -0.5); }, 450);
    let frame;
    const draw = () => {
      g.clearRect(0, 0, window.innerWidth, window.innerHeight);
      for (const p of parts) {
        p.vy += 0.32; p.vx *= 0.99; p.vy *= 0.99;
        p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life++;
        g.save();
        g.translate(p.x, p.y);
        g.rotate(p.rot);
        g.globalAlpha = Math.max(0, 1 - p.life / 260);
        g.fillStyle = p.color;
        if (p.shape === 'circle') { g.beginPath(); g.arc(0, 0, p.size / 2.4, 0, Math.PI * 2); g.fill(); }
        else g.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2 * (0.4 + Math.abs(Math.sin(p.rot * 2))));
        g.restore();
      }
      if (parts.some((p) => p.life < 260 && p.y < window.innerHeight + 40)) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(frame); clearTimeout(later); window.removeEventListener('resize', resize); };
  }, [burst]);
  return <canvas className="confetti" ref={ref} />;
}

export default function Results({ category, result, play, onAgain, onHome }) {
  const { score, right, total, bestStreak, log, record } = result;
  const ratio = right / total;
  const shown = useCountUp(score);
  const [open, setOpen] = useState(false);
  const [burst, setBurst] = useState(ratio >= 0.5 ? 1 : 0);

  useEffect(() => { if (ratio >= 0.5) play('win'); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const [emoji, title, text] =
    ratio === 1 ? ['🏆', 'Անթերի՜', 'Բոլոր պատասխանները ճիշտ են։ Դու իսկական գիտակ ես։']
      : ratio >= 0.75 ? ['🌟', 'Հիանալի՜', 'Գրեթէ ամէն ինչ գիտես։']
        : ratio >= 0.5 ? ['👏', 'Շատ լաւ', 'Կէսից աւելին ճիշտ է։ Մի քիչ էլ՝ եւ ռեկորդ։']
          : ['💪', 'Վատ չէ', 'Փորձիր կրկին, այս անգամ աւելի լաւ կստացուի։'];

  const r = 70;
  const c = 2 * Math.PI * r;

  return (
    <section className="results" style={{ '--hue': category.hue }}>
      <Confetti burst={burst} />
      <div className="result-card">
        <div className="result-emoji" onClick={() => { setBurst((b) => b + 1); play('win'); }} title="Եւս մէկ անգամ 🎉">{emoji}</div>
        {record && <div className="record">🏆 Նոր ռեկորդ</div>}
        <h2>{title}</h2>
        <p className="muted">{text}</p>

        <div className="gauge">
          <svg viewBox="0 0 160 160">
            <circle className="gauge-track" cx="80" cy="80" r={r} />
            <circle className="gauge-bar" cx="80" cy="80" r={r} strokeDasharray={c} style={{ '--off': c * (1 - ratio), '--full': c }} />
          </svg>
          <div className="gauge-text">
            <b>{shown}</b>
            <small>միաւոր</small>
          </div>
        </div>

        <div className="stats">
          <div><b>{right}/{total}</b><small>ճիշտ</small></div>
          <div><b>{Math.round(ratio * 100)}%</b><small>ճշգրտութիւն</small></div>
          <div><b>🔥 {bestStreak}</b><small>լաւագոյն շարք</small></div>
        </div>

        <div className="actions">
          <button className="primary" onClick={onAgain}>↻ Կրկին խաղալ</button>
          <button className="secondary" onClick={onHome}>Այլ թեմա</button>
        </div>

        <button className="review-toggle" onClick={() => setOpen(!open)} aria-expanded={open}>
          Պատասխանները <span className={open ? 'up' : ''}>⌄</span>
        </button>
        <ol className={`review ${open ? 'open' : ''}`}>
          {log.map((l, i) => {
            const ok = l.picked === l.answer;
            return (
              <li key={i} className={ok ? 'ok' : 'bad'} style={{ '--i': i }}>
                <span className="review-mark">{ok ? '✓' : '✕'}</span>
                <div>
                  <p>{l.q}</p>
                  <small>
                    {!ok && <><s>{l.picked >= 0 ? l.options[l.picked] : l.picked === -1 ? 'ժամանակը սպառուեց' : 'բաց թողնուած'}</s> → </>}
                    <b>{l.options[l.answer]}</b>
                    {ok && <em> +{l.gained}</em>}
                  </small>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
