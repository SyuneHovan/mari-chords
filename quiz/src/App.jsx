import { useEffect, useState } from 'react';
import Background from './components/Background.jsx';
import Home from './components/Home.jsx';
import Quiz from './components/Quiz.jsx';
import Results from './components/Results.jsx';
import { makeRound } from './questions.js';
import { sounds } from './sound.js';

function useStored(key, initial) {
  const [value, setValue] = useState(() => {
    try { return JSON.parse(localStorage.getItem(key)) ?? initial; } catch { return initial; }
  });
  useEffect(() => { localStorage.setItem(key, JSON.stringify(value)); }, [key, value]);
  return [value, setValue];
}

export default function App() {
  const [screen, setScreen] = useState('home');
  const [category, setCategory] = useState(null);
  const [round, setRound] = useState([]);
  const [result, setResult] = useState(null);
  const [settings, setSettings] = useStored('quiz-settings', { timer: true, sound: true });
  const [best, setBest] = useStored('quiz-best', {});

  const play = (name) => settings.sound && sounds[name]?.();

  const start = (cat) => {
    setCategory(cat);
    setRound(makeRound(cat));
    setScreen('quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const finish = (res) => {
    const previous = best[category.id];
    const record = !previous || res.score > previous.score;
    if (record) setBest({ ...best, [category.id]: { score: res.score, right: res.right, total: res.total } });
    setResult({ ...res, record: record && res.right > 0 });
    setScreen('results');
  };

  return (
    <>
      <Background hue={category && screen !== 'home' ? category.hue : 268} />
      <main className="shell">
        {screen === 'home' && (
          <Home onStart={start} best={best} settings={settings} setSettings={setSettings} play={play} />
        )}
        {screen === 'quiz' && (
          <Quiz
            key={round.map((r) => r.q).join()}
            category={category}
            round={round}
            settings={settings}
            play={play}
            onFinish={finish}
            onQuit={() => setScreen('home')}
          />
        )}
        {screen === 'results' && (
          <Results
            category={category}
            result={result}
            play={play}
            onAgain={() => start(category)}
            onHome={() => setScreen('home')}
          />
        )}
      </main>
    </>
  );
}
