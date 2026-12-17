import { useCallback, useEffect, useRef, useState } from 'react';

const SECONDS = 20;
const LETTERS = ['Ա', 'Բ', 'Գ', 'Դ'];

function TimerRing({ left, total }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  const part = Math.max(0, left / total);
  const danger = left <= 5;
  return (
    <div className={`ring ${danger ? 'danger' : ''}`} aria-label={`${Math.ceil(left)} վայրկեան`}>
      <svg viewBox="0 0 64 64">
        <circle className="ring-track" cx="32" cy="32" r={r} />
        <circle className="ring-bar" cx="32" cy="32" r={r} strokeDasharray={c} strokeDashoffset={c * (1 - part)} />
      </svg>
      <span>{Math.ceil(left)}</span>
    </div>
  );
}

function Ripple({ ripples }) {
  return ripples.map((rp) => <span key={rp.id} className="ripple" style={{ left: rp.x, top: rp.y }} />);
}

export default function Quiz({ category, round, settings, play, onFinish, onQuit }) {
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState(null); // option index, or -1 when time ran out
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [log, setLog] = useState([]);
  const [hidden, setHidden] = useState([]);
  const [fiftyLeft, setFiftyLeft] = useState(1);
  const [skipLeft, setSkipLeft] = useState(1);
  const [left, setLeft] = useState(SECONDS);
  const [pop, setPop] = useState(null);
  const [ripples, setRipples] = useState({});
  const [bump, setBump] = useState(0);
  const lastTick = useRef(null);

  const item = round[idx];
  const locked = picked !== null;
  const last = idx === round.length - 1;

  // Countdown
  useEffect(() => {
    if (!settings.timer || locked) return;
    const started = performance.now() - (SECONDS - left) * 1000;
    let frame;
    const step = (now) => {
      const remaining = Math.max(0, SECONDS - (now - started) / 1000);
      setLeft(remaining);
      const whole = Math.ceil(remaining);
      if (whole <= 5 && whole > 0 && lastTick.current !== whole) { lastTick.current = whole; play('tick'); }
      if (remaining <= 0) answer(-1);
      else frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, locked, settings.timer]);

  const answer = useCallback((choice, e) => {
    if (picked !== null) return;
    if (choice >= 0 && hidden.includes(choice)) return;
    setPicked(choice);
    const right = choice === item.answer;
    if (e?.currentTarget) {
      const rect = e.currentTarget.getBoundingClientRect();
      const x = (e.clientX ?? rect.left + rect.width / 2) - rect.left;
      const y = (e.clientY ?? rect.top + rect.height / 2) - rect.top;
      setRipples({ [choice]: [{ id: Date.now(), x, y }] });
    }
    let gained = 0;
    if (right) {
      const timeBonus = settings.timer ? Math.round((left / SECONDS) * 50) : 25;
      const streakBonus = Math.min(streak, 5) * 10;
      gained = 100 + timeBonus + streakBonus;
      setScore((s) => s + gained);
      setStreak((s) => { const n = s + 1; setBestStreak((b) => Math.max(b, n)); return n; });
      setPop({ id: Date.now(), text: `+${gained}` });
      setBump((b) => b + 1);
      play('right');
      navigator.vibrate?.(20);
    } else {
      setStreak(0);
      play('wrong');
      navigator.vibrate?.([30, 40, 30]);
    }
    setLog((l) => [...l, { q: item.q, options: item.options, answer: item.answer, picked: choice, gained }]);
  }, [picked, hidden, item, left, streak, settings.timer, play]);

  const next = useCallback(() => {
    if (!locked) return;
    play('click');
    if (last) {
      const right = log.filter((l) => l.picked === l.answer).length;
      onFinish({ score, right, total: round.length, bestStreak, log });
      return;
    }
    setIdx((i) => i + 1);
    setPicked(null);
    setHidden([]);
    setLeft(SECONDS);
    setRipples({});
    lastTick.current = null;
  }, [locked, last, log, score, bestStreak, round.length, onFinish, play]);

  const fifty = () => {
    if (locked || !fiftyLeft) return;
    const wrong = [0, 1, 2, 3].filter((i) => i !== item.answer);
    const keep = wrong[Math.floor(Math.random() * wrong.length)];
    setHidden(wrong.filter((i) => i !== keep));
    setFiftyLeft(0);
    play('click');
  };

  const skip = () => {
    if (locked || !skipLeft) return;
    setSkipLeft(0);
    setPicked(-2);
    setLog((l) => [...l, { q: item.q, options: item.options, answer: item.answer, picked: -2, gained: 0 }]);
    play('click');
  };

  useEffect(() => {
    const key = (e) => {
      if (e.key >= '1' && e.key <= '4') answer(Number(e.key) - 1);
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); next(); }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [answer, next]);

  const status = picked === null ? null : picked === item.answer ? 'right' : picked === -1 ? 'timeout' : picked === -2 ? 'skip' : 'wrong';
  const verdict = {
    right: ['🎉', streak > 1 ? `Ճիշտ է․ ${streak} անընդմէջ` : 'Ճիշտ է'],
    wrong: ['😬', 'Սխալ է'],
    timeout: ['⌛', 'Ժամանակն աւարտուեց'],
    skip: ['⏭️', 'Բաց թողնուեց'],
  }[status];

  return (
    <section className="quiz" style={{ '--hue': category.hue }}>
      <div className="topbar">
        <button className="ghost" onClick={onQuit} aria-label="Գլխաւոր էջ">←</button>
        <div className="topbar-title"><span>{category.emoji}</span> {category.title}</div>
        <div className="score" key={bump}>
          <small>միաւոր</small>
          <b>{score}</b>
          {pop && <span key={pop.id} className="score-pop">{pop.text}</span>}
        </div>
      </div>

      <div className="progress">
        {round.map((_, i) => {
          const entry = log[i];
          const cls = i === idx && !entry ? 'now' : entry ? (entry.picked === entry.answer ? 'ok' : 'bad') : '';
          return <span key={i} className={`dot ${cls}`} />;
        })}
      </div>

      <div className="stage" key={idx}>
        <div className="question-head">
          <span className="count">Հարց {idx + 1} / {round.length}</span>
          <div className="head-right">
            <span className={`streak ${streak > 1 ? 'hot' : ''}`} key={`s${streak}`}>🔥 {streak}</span>
            {settings.timer && <TimerRing left={locked ? left : left} total={SECONDS} />}
          </div>
        </div>

        <h2 className="question">{item.q}</h2>

        <div className="options">
          {item.options.map((opt, i) => {
            const gone = hidden.includes(i);
            let cls = '';
            if (locked) {
              if (i === item.answer) cls = 'right';
              else if (i === picked) cls = 'wrong';
              else cls = 'dim';
            }
            return (
              <button
                key={i}
                className={`option ${cls} ${gone ? 'gone' : ''}`}
                style={{ '--i': i }}
                disabled={gone || (locked && cls === 'dim')}
                onClick={(e) => answer(i, e)}
              >
                <span className="letter">{LETTERS[i]}</span>
                <span className="opt-text">{opt}</span>
                <span className="mark">{cls === 'right' ? '✓' : cls === 'wrong' ? '✕' : <kbd>{i + 1}</kbd>}</span>
                <Ripple ripples={ripples[i] || []} />
              </button>
            );
          })}
        </div>

        {!locked && (
          <div className="lifelines">
            <button className="pill" onClick={fifty} disabled={!fiftyLeft}>✂️ 50/50</button>
            <button className="pill" onClick={skip} disabled={!skipLeft}>⏭️ Բաց թողնել</button>
          </div>
        )}

        {locked && (
          <div className={`feedback ${status}`}>
            <div className="feedback-head">
              <span className="feedback-emoji">{verdict[0]}</span>
              <b>{verdict[1]}</b>
            </div>
            <p>💡 {item.fact}</p>
            <button className="primary" onClick={next} autoFocus>
              {last ? 'Տեսնել արդիւնքը' : 'Յաջորդ հարցը'} <span>→</span>
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
