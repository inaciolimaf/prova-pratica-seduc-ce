import type { MiniLesson } from "./lessons";

/** One short lesson on the board: its title, the intro, the terms or the paragraphs. */
export function MiniLessonBlock({ lesson }: { lesson: MiniLesson }) {
  return (
    <section className="start-lesson">
      <h3 className="start-lesson-title">{lesson.title}</h3>
      <p>{lesson.intro}</p>
      {lesson.items && (
        <dl className="flex flex-col gap-2">
          {lesson.items.map((item) => (
            <div key={item.term}>
              <dt className="font-bold">{item.term}</dt>
              <dd className="text-muted">{item.text}</dd>
            </div>
          ))}
        </dl>
      )}
      {lesson.paragraphs?.map((text) => (
        <p key={text} className="text-muted">
          {text}
        </p>
      ))}
    </section>
  );
}
