import { figureExplanations, figureQuestions, figureTopics, type FigureTopic } from "../lib/fetch-figure-help";
import { useRef } from "react";

export function FetchFigureHelp({ topic, countyGDP, totalGDP, ask }: { topic?: FigureTopic; countyGDP?: boolean; totalGDP?: boolean; ask: (question: string) => void }) {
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
      {topic === "cause" && <>
        {countyGDP && <p>County GDP measures total economic output. To investigate a gap, check how much each industry contributed in the same year. Population provides context for the size of each county.</p>}
        <div className="fetch-actions">
          <button onClick={() => select(figureQuestions.sources)}>Check source records</button>
          {countyGDP && <button onClick={() => select("Compare population")}>Compare population for these places</button>}
        </div>
      </>}
      {(topic === "sources" || topic === "calculation") && (
        <div className="fetch-actions">
          <button onClick={() => select("Show the figures again")}>Show the figures again</button>
        </div>
      )}
      <details ref={menu}>
        <summary>Help with these figures</summary>
        <div className="fetch-actions">
          {figureTopics.filter(key => key !== "calculation" || totalGDP).map(key => (
            <button key={key} onClick={() => select(figureQuestions[key])}>{figureQuestions[key]}</button>
          ))}
        </div>
      </details>
    </div>
  );
}
