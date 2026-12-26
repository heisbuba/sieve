const UNIT_MINUTES = { m: 1, h: 60, d: 1440, w: 10080, mo: 43200, y: 525600 };
const AGE_TOKEN = /\bage:(\d+)(mo|[mhdwy])(?:-(\d+)(mo|[mhdwy]))?(?!\S)/;
const BEFORE_TOKEN = /\bbefore:(\d{4}-\d{2}-\d{2})(?!\S)/;

// Splits a query into plain text and a time range
export function parseSearch(query) {
  const age = query.match(AGE_TOKEN);
  const before = query.match(BEFORE_TOKEN);
  const ago = (count, unit) => Date.now() - count * UNIT_MINUTES[unit] * 60000;
  let oldest = 0;
  let newest = Infinity;
  if (age && age[3]) [oldest, newest] = [ago(age[3], age[4]), ago(age[1], age[2])];
  else if (age) oldest = ago(age[1], age[2]);
  if (before) newest = Math.min(newest, new Date(`${before[1]}T00:00`).getTime());
  const text = query.replace(AGE_TOKEN, "").replace(BEFORE_TOKEN, "").trim();
  return { text, isInRange: (time) => time >= oldest && time <= newest };
}
