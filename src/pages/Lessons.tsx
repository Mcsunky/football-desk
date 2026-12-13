import { longDate } from '../lib/format';
import { ledger } from '../lib/ledger';
import type { DeskId, Lesson } from '../lib/types';

function groupsFor() {
  const map = new Map<string, { date: string; desk: DeskId; lessons: Lesson[] }>();
  for (const lesson of ledger.lessons) {
    const key = `${lesson.date}:${lesson.desk}`;
    const group = map.get(key);
    if (group) group.lessons.push(lesson);
    else map.set(key, { date: lesson.date, desk: lesson.desk, lessons: [lesson] });
  }
  return [...map.values()].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return a.desk === 'D' ? -1 : 1;
  });
}

export function LessonsIntro() {
  const count = ledger.lessons.length;
  return (
    <>
      <h1>Lessons</h1>
      <p className="kick">{count === 1 ? '1 note' : `${count} notes`} written at the audit and copied from the day files.</p>
    </>
  );
}

export function LessonsPage() {
  const groups = groupsFor();

  return (
    <>
      {groups.map((group) => (
        <section key={`${group.date}-${group.desk}`} className="block" aria-labelledby={`lessons-${group.date}-${group.desk}`}>
          <div className="sec-head">
            <h2 id={`lessons-${group.date}-${group.desk}`}>{longDate(group.date)}</h2>
            <span className="note">{group.desk === 'D' ? '6-Seat' : 'Baseline'}</span>
          </div>
          <ul className="lesson-list">
            {group.lessons.map((lesson) => (
              <li key={lesson.id}>{lesson.text}</li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
