// Two watchers run at once. "a" does the checks; "b" stands by and only steps in when
// observations stop, for example when GitHub loses the machine "a" was running on.
export const FRESH_SECONDS = { a: 200, b: 600 };
export function shouldRun(slot, generatedAt, now) {
  const limit = FRESH_SECONDS[slot];
  if (!limit) return true;
  const age = (now - Date.parse(generatedAt)) / 1000;
  return !(age >= 0 && age < limit);
}
