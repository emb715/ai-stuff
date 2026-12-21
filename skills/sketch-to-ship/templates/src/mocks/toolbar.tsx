// The demo toolbar. Rendered in its own root, outside the app's tree and
// outside <main>, so the click check ignores it. Also carries the
// "demo data" marker so a screenshot is never mistaken for production.
import { axes, currentScenario, setScenario, clearScenario, type Axis } from "./scenarios";
import { clock } from "./clock";
import { resetDb } from "./db";

const labels: Record<Axis, string> = { data: "Data", net: "Network", as: "Signed in as" };

export function DemoToolbar() {
  const scenario = currentScenario();
  return (
    <aside className="demo-toolbar" aria-label="Demo controls">
      <strong className="demo-toolbar__marker">Demo data</strong>
      {(Object.keys(axes) as Axis[]).map((axis) => (
        <label key={axis}>
          {labels[axis]}{" "}
          <select value={scenario[axis]} onChange={(event) => setScenario(axis, event.target.value)}>
            {axes[axis].values.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
      ))}
      {scenario.scoped ? <span title="Per-endpoint overrides">{scenario.scoped}</span> : null}
      <button
        type="button"
        onClick={() => clock.advance(60_000)}
        title="Polled resources pick up the new time on their next poll"
      >
        Advance 1 min
      </button>
      <button
        type="button"
        onClick={() => {
          resetDb();
          clock.reset();
          clearScenario();
          window.location.assign(window.location.pathname);
        }}
      >
        Reset data
      </button>
    </aside>
  );
}
