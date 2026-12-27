/**
 * figures.jsx: the MAGPIE posts' figures as the server sees them, each wrapped
 * as an island (src/app/islands/). The components are in live.jsx.
 */

import { island } from '../../islands/island';
import { islands } from './live';

export const magpieFigures = Object.fromEntries(
  Object.entries(islands).map(([name, Component]) => [name, island(`magpie/${name}`, Component)]),
);
