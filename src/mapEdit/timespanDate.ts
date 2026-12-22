import { makeDate, Modifier, type GrampsDate } from "@gramps-connect/gramps-date";
import { dateParts, type Timespan } from "../shapeDates.js";

/** A shape's dates (shapeDates.ts) as a Gramps date, to show as text: one
 * day, month or year; "from ... to ..."; or open at one end. */
export function timespanToDate(span: Timespan): GrampsDate {
  const part = (text: string | undefined): [number, number, number] => {
    const [year, month, day] = dateParts(text) ?? [0, 0, 0];
    return [day, month, year];
  };
  const { begin, end } = span;
  if (begin && end) {
    return begin === end ? makeDate({ start: part(begin) }) : makeDate({ modifier: Modifier.SPAN, start: part(begin), stop: part(end) });
  }
  return begin ? makeDate({ modifier: Modifier.FROM, start: part(begin) }) : makeDate({ modifier: Modifier.TO, start: part(end) });
}
