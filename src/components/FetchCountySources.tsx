import { placeKey, placeLabel, type ComparisonPlace, type CountyFigure } from "../lib/fetch-county-comparison";

export function FetchCountySources({ measure, places, rows, year }: {
  measure: string;
  places: ComparisonPlace[];
  rows: (CountyFigure | undefined)[];
  year?: string;
}) {
  return (
    <section className="fetch-measure" aria-label={"Sources for " + measure + (year ? " in " + year : "")}>
      <h4>{measure}{year && " · " + year}</h4>
      <ul>
        {places.map((place, index) => {
          const row = rows[index];
          return (
            <li key={placeKey(place)}>
              <strong>{placeLabel(place)}</strong>
              <p>{row?.source && /^https?:\/\//i.test(row.url || "")
                ? <a href={row.url} target="_blank" rel="noreferrer">{row.source}</a>
                : row?.source || (row ? "Source unavailable" : "Checking the source…")}</p>
              {row && <p>{row.text}{row.period && " · " + row.period}</p>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
