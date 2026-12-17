import { Observer } from "astronomy-engine";
import rows from "./stars.json";

// Approximate city centres (GeoNames). Independent of the sighting data.
export const observers = {
  Toronto: new Observer(43.653, -79.384, 0),
  Ottawa: new Observer(45.411, -75.698, 0),
  Montréal: new Observer(45.509, -73.588, 0),
};
export type City = keyof typeof observers;

type Row = [number,number,number,number,number|null,string|null,number|null];
export const stars = (rows as Row[]).map(([hip, , , mag, bv, name, distance]) => {
  const index = bv ?? 0.4;
  const color = index < 0 ? "#aecfff" : index < 0.4 ? "#d7eeff"
    : index < 0.85 ? "#fff9ee" : index < 1.35 ? "#ffd6af" : "#ffaf86";
  return {id:String(hip), name: name || (hip > 0 ? "HIP " : "HYG ") + Math.abs(hip),
    mag, distance, color};
});
