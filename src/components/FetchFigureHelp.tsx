import { figureExplanations, figureQuestions, figureTopics, type FigureTopic } from "../lib/fetch-figure-help";
import { useRef } from "react";

export function FetchFigureHelp({ topic, ask }: { topic?: FigureTopic; ask: (question: string) => void }) {
  const menu = useRef<HTMLDetailsElement>(null);
  function select(question: string) {
    if (menu.current) {
      menu.current.open = false;
      menu.current.querySelector("summary")?.focus();
    }
    ask(question);
  }
  return (
    <div className="fetch-figure-help">
      {topic && <p>{figureExplanations[topic]}</p>}
      {topic === "sources" && (
        <div className="fetch-actions">
          <button onClick={() => select("Show the figures again")}>Show the figures again</button>
        </div>
      )}
      <details ref={menu}>
        <summary>Help with these figures</summary>
        <div className="fetch-actions">
          {figureTopics.map(key => (
            <button key={key} onClick={() => select(figureQuestions[key])}>{figureQuestions[key]}</button>
          ))}
        </div>
      </details>
    </div>
  );
}
