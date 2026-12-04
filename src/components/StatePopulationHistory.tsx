import { useState } from "react";
import { stateData } from "../lib/fetch-state-data";
import { StatePopulationSources } from "./StatePopulationSources";

export default function StatePopulationHistory({name, year}: {name: string; year: number}) {
  const population = stateData[name].population;
  const years = Object.keys(population).map(Number).sort((a, b) => b - a);
  const decades = [...new Set(years.map(y => Math.floor(y / 10) * 10))];
  const [decade, setDecade] = useState(years.includes(year) ? Math.floor(year / 10) * 10 : decades[0]);
  const shown = years.filter(y => y >= decade && y < decade + 10);
  return <>
    <p>Estimated residents on July 1 each year, {years.at(-1)}–{years[0]}.</p>
    <label>Decade <select value={decade} onChange={e => setDecade(Number(e.target.value))}>
      {decades.map(d => <option key={d} value={d}>{d}s</option>)}
    </select></label>
    <table><thead><tr><th scope="col">Year</th><th scope="col">Residents</th></tr></thead>
      <tbody>{shown.map(y => <tr key={y}><th scope="row">{y}</th><td>{population[y].toLocaleString("en-US")}</td></tr>)}</tbody>
    </table>
    <p><StatePopulationSources from={shown.at(-1)!} to={shown[0]} /></p>
  </>;
}
