const fold = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const matches = (text: string, query: string): boolean => fold(text).includes(fold(query.trim()));

export const SearchText = {
  matches: matches,
};
