import fs from 'node:fs';
import { AIRLINE } from './brand/airlineBrand.js';

// JSON carries the domain cast; the shared package supplies the airline name in both mock and story rendering.
export function loadVerticals() {
  const verticals = JSON.parse(fs.readFileSync(new URL('../data/verticals.json', import.meta.url), 'utf8'));
  const airline = verticals.find((v) => v.id === AIRLINE.vertical);
  airline.cast.org = AIRLINE.name;
  airline.cast.server = `${AIRLINE.shortName} bookings MCP server`;
  airline.cast.sibling = `${AIRLINE.shortName} loyalty MCP server`;
  return verticals;
}
