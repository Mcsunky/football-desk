import { useEffect, useMemo, useState } from 'react';
import { deskName, longDate } from '../lib/format';
import { ledger } from '../lib/ledger';
import type { DeskId, Lesson } from '../lib/types';

const MARKETS: { id: string; label: string; test: RegExp | null }[] = [
  { id: 'all', label: 'Any wording', test: null },
  { id: 'home', label: 'Home win', test: /home win/i },
  { id: 'o15', label: 'Over 1.5', test: /O1\.5|Over 1\.5/i },
  { id: 'o25', label: 'Over 2.5', test: /O2\.5|Over 2\.5/i },
  { id: 'under', label: 'Under', test: /Under/ },
  { id: 'gg', label: 'Both teams to score', test: /\bGG\b|both teams to score|BTTS/i },
  { id: 'cs', label: 'Correct score', test: /correct score/i },
  { id: 'f7', label: 'First 7', test: /First 7/ },
];

function lessonMatches(lesson: Lesson, query: string, market: string, date: string, desk: string) {
  if (desk !== 'all' && lesson.desk !== desk) return false;
  if (date !== 'all' && lesson.date !== date) return false;
  if (query && !lesson.text.toLowerCase().includes(query.toLowerCase())) return false;
  const rule = MARKETS.find((item) => item.id === market);
  if (rule?.test && !rule.test.test(lesson.text)) return false;
  return true;
}

export function LessonsPage() {
  const [query, setQuery] = useState('');
  const [market, setMarket] = useState('all');
  const [date, setDate] = useState('all');
  const [desk, setDesk] = useState('all');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const nextDesk = params.get('desk');
    const nextDate = params.get('date');
    const nextMarket = params.get('market');
    const nextQuery = params.get('q');
    if (nextDesk === 'D' || nextDesk === 'B') setDesk(nextDesk);
    if (nextDate && ledger.lessons.some((lesson) => lesson.date === nextDate)) setDate(nextDate);
    if (nextMarket && MARKETS.some((item) => item.id === nextMarket)) setMarket(nextMarket);
    if (nextQuery) setQuery(nextQuery);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const params = new URLSearchParams();
    if (desk !== 'all') params.set('desk', desk);
    if (date !== 'all') params.set('date', date);
    if (market !== 'all') params.set('market', market);
    if (query.trim()) params.set('q', query.trim());
    const search = params.toString();
    window.history.replaceState(null, '', `${window.location.pathname}${search ? `?${search}` : ''}`);
  }, [ready, desk, date, market, query]);

  const dates = useMemo(
    () => [...new Set(ledger.lessons.map((lesson) => lesson.date))].sort((a, b) => b.localeCompare(a)),
    [],
  );

  const groups = useMemo(() => {
    const keys = [...new Set(ledger.lessons.map((lesson) => `${lesson.date}:${lesson.desk}`))].sort((a, b) => {
      const [dateA, deskA] = a.split(':') as [string, DeskId];
      const [dateB] = b.split(':');
      if (dateA !== dateB) return dateB.localeCompare(dateA);
      return deskA === 'D' ? -1 : 1;
    });
    return keys.map((key) => {
      const [groupDate, deskId] = key.split(':') as [string, DeskId];
      const lessons = ledger.lessons.filter(
        (lesson) => lesson.date === groupDate && lesson.desk === deskId && lessonMatches(lesson, query.trim(), market, date, desk),
      );
      return { key, date: groupDate, deskId, lessons };
    });
  }, [query, market, date, desk]);

  const visible = groups.reduce((sum, group) => sum + group.lessons.length, 0);

  return (
    <div className="wrap">
      <header className="page-head">
        <h1>Lessons <span className="hl">learned</span></h1>
        <p className="lede">Notes written at the audit and copied from the day file. Search the wording, or keep to one date.</p>
      </header>

      <form className="filters" onSubmit={(event) => event.preventDefault()}>
        <div className="search">
          <label htmlFor="lesson-search">Search the wording</label>
          <input
            id="lesson-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <fieldset>
          <legend>Desk</legend>
          {[
            { id: 'all', label: 'Both desks' },
            { id: 'D', label: 'Football Desk' },
            { id: 'B', label: 'Football Tips' },
          ].map((option) => (
            <button key={option.id} type="button" aria-pressed={desk === option.id} onClick={() => setDesk(option.id)}>
              {option.label}
            </button>
          ))}
        </fieldset>
        <fieldset>
          <legend>Mentioned in the note</legend>
          {MARKETS.map((option) => (
            <button key={option.id} type="button" aria-pressed={market === option.id} onClick={() => setMarket(option.id)}>
              {option.label}
            </button>
          ))}
        </fieldset>
        <fieldset>
          <legend>
            <label htmlFor="lesson-date">Date</label>
          </legend>
          <select id="lesson-date" value={date} onChange={(event) => setDate(event.target.value)}>
            <option value="all">All dates</option>
            {dates.map((iso) => (
              <option key={iso} value={iso}>
                {longDate(iso)}
              </option>
            ))}
          </select>
        </fieldset>
      </form>

      <p className="num result-count">{visible === 1 ? '1 lesson' : `${visible} lessons`}</p>
      {visible === 0 ? <p>No lesson contains that wording.</p> : null}

      {groups.map((group) =>
        group.lessons.length === 0 ? null : (
          <section key={group.key} className="lesson-group" aria-labelledby={`lessons-${group.key}`}>
            <h2 id={`lessons-${group.key}`}>
              {longDate(group.date)}, {deskName(group.deskId)}
            </h2>
            {group.lessons.map((lesson) => (
              <blockquote key={lesson.id} className={lesson.desk === 'D' ? 'lesson lesson-desk' : 'lesson lesson-base'}>
                <p>{lesson.text}</p>
              </blockquote>
            ))}
          </section>
        ),
      )}
    </div>
  );
}
