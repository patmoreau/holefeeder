// Hand-rolled rather than using URL: React Native's URL has no searchParams, and
// Buffer does not exist there either, so both would pass in Jest and crash on device.
const parse = (query: string): Record<string, string> => {
  const params: Record<string, string> = {};
  for (const pair of query.split('&')) {
    if (!pair) continue;
    const separator = pair.indexOf('=');
    if (separator < 0) continue;
    const key = decodeURIComponent(pair.slice(0, separator).replace(/\+/g, ' '));
    params[key] = decodeURIComponent(pair.slice(separator + 1).replace(/\+/g, ' '));
  }
  return params;
};

export const LinkQuery = {
  parse: parse,
};
