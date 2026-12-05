const HOUR = 3_600_000;

export function createLimit(max: number, period = HOUR) {
  let uses: number[] = [];
  return () => {
    const now = Date.now();
    uses = uses.filter((time) => now - time < period);
    return uses.length < max && uses.push(now) > 0;
  };
}
