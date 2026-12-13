import { deskName, longDate } from '../lib/format';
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

export function LessonsPage() {
  const groups = groupsFor();
  const count = ledger.lessons.length;

  return (
    <div className="stack">
      <header className="page-head">
        <h1>Lessons</h1>
        <p className="lede">
          {count === 1 ? '1 note' : `${count} notes`} written at the audit and copied from the day files.
        </p>
      </header>
      {groups.map((group) => (
        <section key={`${group.date}-${group.desk}`} className="lesson-group" aria-labelledby={`lessons-${group.date}-${group.desk}`}>
          <h2 id={`lessons-${group.date}-${group.desk}`}>
            {longDate(group.date)}, {deskName(group.desk)}
          </h2>
          {group.lessons.map((lesson) => (
            <blockquote key={lesson.id} className="lesson">
              <p>{lesson.text}</p>
            </blockquote>
          ))}
        </section>
      ))}
    </div>
  );
}
