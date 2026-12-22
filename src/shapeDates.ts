// When a drawn shape is on the map: its own dates, kept in the `timespan`
// property where a KML <TimeSpan> lands ({ begin, end }, each a year, a
// year and month, or a whole date; either may be missing). A shape without
// one is always shown. Shared by the player, the editor and Gramps
// Connect's own maps, so they all show the same shapes for a year.
import type { Feature } from "geojson";

export interface Timespan {
  begin?: string;
  end?: string;
}

/** [year, month, day], 0 for a part that isn't given. */
type DateParts = [number, number, number];

// A time after the day ("1990-05-01T10:00:00Z") is allowed and ignored.
const DATE = /^(-?\d{4,})(?:-(\d{2})(?:-(\d{2})(?:T.*)?)?)?$/;

export function dateParts(text: unknown): DateParts | null {
  const match = typeof text === "string" ? DATE.exec(text.trim()) : null;
  return match ? [Number(match[1]), Number(match[2] ?? 0), Number(match[3] ?? 0)] : null;
}

function compare(a: DateParts, b: DateParts): number {
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
}

/** A shape's own dates, without any end that can't be read; undefined when
 * it has none. */
export function shapeTimespan(feature: Feature): Timespan | undefined {
  const raw = feature.properties?.timespan as Timespan | null | undefined;
  if (!raw || typeof raw !== "object") return undefined;
  const begin = dateParts(raw.begin) ? raw.begin!.trim() : undefined;
  const end = dateParts(raw.end) ? raw.end!.trim() : undefined;
  return begin || end ? { ...(begin ? { begin } : {}), ...(end ? { end } : {}) } : undefined;
}

/** Shapes with the same name are versions of one thing (a county as its
 * boundary changed). A date in brackets after the name, as the Atlas of
 * Historical County Boundaries writes it ("APPLING (1818-12-15)"), isn't
 * part of it. */
function versionName(feature: Feature): string {
  const name = feature.properties?.name;
  return typeof name === "string" ? name.replace(/\s*\(-?\d{4}[^)]*\)\s*$/, "").trim() : "";
}

/** Which of one file's shapes are on a map of `year` (null: a map of no
 * particular year), in the same order. A dated shape shows in every year it
 * touches, the same as a dated image overlay. Of several versions that
 * would show together, one that ended by the time another began gives way
 * to it: the year a boundary changed shows the new one, and a map of no
 * particular year the last. */
export function shapesInYear(features: Feature[], year: number | null): boolean[] {
  const rounded = year === null ? null : Math.round(year);
  const spans = features.map((feature) => {
    const span = shapeTimespan(feature);
    return span && { begin: dateParts(span.begin), end: dateParts(span.end) };
  });
  const shown = spans.map((span) => !span || rounded === null
    || ((!span.begin || span.begin[0] <= rounded) && (!span.end || span.end[0] >= rounded)));

  const versions = new Map<string, number[]>();
  spans.forEach((span, i) => {
    const name = span && shown[i] ? versionName(features[i]) : "";
    if (name) versions.set(name, [...(versions.get(name) ?? []), i]);
  });
  for (const group of versions.values()) {
    const givesWay = group.filter((i) => {
      const { begin, end } = spans[i]!;
      return end && group.some((j) => {
        const later = spans[j]!.begin;
        return later && (!begin || compare(later, begin) > 0) && compare(end, later) <= 0;
      });
    });
    for (const i of givesWay) shown[i] = false;
  }
  return shown;
}

/** A timespan as an EDTF interval ("1850/1860", "1850/.."), the one-string
 * form the map editor carries on its canvas; undefined for none. */
export function timespanToEdtf(span: Timespan | undefined): string | undefined {
  return span?.begin || span?.end ? `${span.begin ?? ".."}/${span.end ?? ".."}` : undefined;
}

/** The dates an EDTF value covers ("1850", "1850/1860", "../1850",
 * "[1850..1860]"; "about" marks are dropped), or undefined when it gives
 * none that can be used. */
export function edtfToTimespan(edtf: string | undefined): Timespan | undefined {
  if (!edtf) return undefined;
  const plain = edtf.trim().replace(/[~?%]/g, "");
  const set = /^\[(.+)\.\.(.+)\]$/.exec(plain);
  const [first, last] = set ? [set[1], set[2]] : plain.includes("/") ? plain.split("/") : [plain, plain];
  const open = (part: string) => part === "" || part === "..";
  if ((!open(first) && !dateParts(first)) || (!open(last) && !dateParts(last))) return undefined;
  if (open(first) && open(last)) return undefined;
  return { ...(open(first) ? {} : { begin: first }), ...(open(last) ? {} : { end: last }) };
}
