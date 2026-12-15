export type Clock = "observed" | "submitted";
export const sum = (numbers: number[]) => numbers.reduce((a, b) => a + b, 0);
export const dot = (clock: Clock) => `<span class="sample ${clock}"></span>`;
const width = 950;
const height = 200;
const round = (n: number) => +n.toFixed(3);

// Horizontal tangents at each sample keep the interpolation between endpoints.
function path(values: number[], ceiling: number, smooth: boolean) {
  const y = (i: number) => round(height * (1 - values[i] / ceiling));
  return values.map((_, i) => {
    const x = i * width / (values.length - 1);
    if (!i) return `M0 ${y(0)}`;
    return smooth ? `C${x - 6} ${y(i-1)} ${x - 4} ${y(i)} ${x} ${y(i)}` : `L${x} ${y(i)}`;
  }).join(" ");
}

export function graph(element: HTMLElement, main: number[], ceiling: number, steps: number,
                      color: string, comparison?: number[], comparisonColor?: string) {
  const gradient = element.id + "-fill";
  const stroke = path(main, ceiling, !!comparison);
  // Keep the counts from obscuring the storm peak when scrubbing earlier hours.
  if (comparison) {
    const peak = Math.max(...main, ...comparison);
    const index = main.findIndex((n, i) => Math.max(n, comparison[i]) === peak);
    element.style.setProperty("--peak", 100 * index / (main.length - 1) + "%");
  }
  let grid = "";
  for (let i = 0; i <= steps; i++) {
    grid += `<div class="gridline" style="bottom:${i * 100 / steps}%"><span>${i * ceiling / steps}</span></div>`;
  }
  element.innerHTML = `${grid}
    <svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none">
      <defs><linearGradient id="${gradient}" x2="0" y2="1">
        <stop stop-color="${color}" stop-opacity=".57"/>
        <stop offset="1" stop-color="${color}" stop-opacity=".065"/>
      </linearGradient></defs>
      <path d="${stroke}L${width} ${height}H0Z" fill="url(#${gradient})"/>
      ${comparison ? `<path class="trace ghost" stroke="${comparisonColor}" d="${path(comparison, ceiling, true)}"/>` : ""}
      <path class="trace" stroke="${color}" d="${stroke}"/>
    </svg>
    <div class="cursor" style="color:${color}"><div class="point"></div></div>
    ${comparison ? '<div class="bubble"></div>' : ''}`;
}

export function mark(element: HTMLElement, index: number, value: number, ceiling: number, last: number) {
  element.style.setProperty("--level", `${100 * value / ceiling}%`);
  const bubble = element.querySelector<HTMLElement>(".bubble");
  if (!bubble) return;
  // Keep the tooltip inside the plot even at the first and last hours.
  bubble.classList.toggle("left", index > last / 2);
}

// One anonymous mark per sighting, ordered by status rather than identity.
export function tally(group: HTMLElement, filed: number, waiting: number, future: number) {
  const total = filed + waiting + future;
  const columns = total <= 20 ? 9 : 16;
  const step = total <= 20 ? 32 : 15;
  const rows = Math.ceil(total / columns);
  const dx = 300 / columns;
  // Centre each group vertically so filtering to Québec keeps a legible chart.
  const top = (75 - step * (rows - 1)) / 2;
  const scale = total <= 20 ? 1.65 : 1;
  group.innerHTML = Array.from({length: total}, (_, i) => {
    const state = i < filed ? "filed" : i < filed + waiting ? "waiting" : "future";
    const x = (i % columns + 0.5) * dx;
    const y = top + Math.floor(i / columns) * step;
    const shape = state === "future" ? "dotMark" : "starMark";
    return `<use href="#${shape}" class="${state}" transform="translate(${x},${y}) scale(${scale})"/>`;
  }).join("");
}
