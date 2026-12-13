/// <reference lib="webworker" />

import { serializeSolution, solve } from './solver/solve';

addEventListener('message', ({ data }) => {
  try {
    const solution = solve(data);
    postMessage({ solution: solution && serializeSolution(solution) });
  } catch (error) {
    postMessage({ error: String(error) });
  }
});
