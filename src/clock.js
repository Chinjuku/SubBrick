import { toDateStr } from './scheduler.js';

// The only place that reads the clock; scheduler.js stays pure
export const today = () => toDateStr(new Date());
