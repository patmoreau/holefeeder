import { SearchText } from './search-text';

describe('SearchText', () => {
  it.each([
    ['unaccented query in accented text', 'épicerie', 'epi'],
    ['accented query in unaccented text', 'epicerie', 'épi'],
    ['cedilla', 'français', 'franca'],
    ['different case', 'épicerie', 'ÉPI'],
    ['surrounding spaces', 'épicerie', ' cerie '],
    ['decomposed accent in the text', 'épicerie'.normalize('NFD'), 'épi'],
    ['decomposed accent in the query', 'épicerie', 'épi'.normalize('NFD')],
    ['empty query', 'épicerie', ''],
    ['blank query', 'épicerie', '  '],
  ])('matches: %s', (_, text, query) => {
    expect(SearchText.matches(text, query)).toBe(true);
  });

  it('does not match a text without the query', () => {
    expect(SearchText.matches('épicerie', 'zoo')).toBe(false);
  });
});
