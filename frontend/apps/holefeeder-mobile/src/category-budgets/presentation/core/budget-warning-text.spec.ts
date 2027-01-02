import { DateOnly, en, fr, Money } from '@holefeeder/shared/core';
import { createInstance } from 'i18next';
import { aCategoryAmounts } from '@/category-budgets/__tests__/category-amounts-for-test';
import { BudgetPeriod } from '@/category-budgets/core/budget-period';
import { CategoryBudget } from '@/category-budgets/core/category-budget';
import { BudgetWarning } from '@/category-budgets/core/warn-about-budgets/budget-warning';
import { BudgetWarningText } from './budget-warning-text';

describe('BudgetWarningText', () => {
  const i18n = createInstance();

  beforeAll(async () => {
    await i18n.init({
      lng: 'fr',
      resources: { en: { translation: en }, fr: { translation: fr } },
      interpolation: { escapeValue: false },
    });
  });

  const textOf = (spent: number, { upcoming = 0, asOf = '2027-01-18', language = 'fr' } = {}) => {
    const period = BudgetPeriod.of({ start: DateOnly.valid('2027-01-01'), end: DateOnly.valid('2027-01-31') }, DateOnly.valid(asOf));
    const category = aCategoryAmounts({ categoryName: 'Loisirs', budgetAmount: Money.valid(250), spentAmount: Money.valid(spent) });
    const budget = { ...CategoryBudget.of(category, Money.valid(upcoming), 0.5) };
    const text = BudgetWarningText.of(BudgetWarning.of(budget, period), {
      t: i18n.getFixedT(language),
      currentLocale: 'en-CA',
      currencyCode: 'CAD',
    });
    return [text.title, text.body];
  };

  it.each([
    ['close to the budget', 228, {}, ['Loisirs : 91 % du budget', 'Il reste $22.00 pour les 13 prochains jours.']],
    ['one day before the end', 228, { asOf: '2027-01-30' }, ['Loisirs : 91 % du budget', 'Il reste $22.00 pour encore 1 jour.']],
    ['on the last day', 228, { asOf: '2027-01-31' }, ['Loisirs : 91 % du budget', 'Il reste $22.00 pour le dernier jour de la période.']],
    ['with nothing left', 250, {}, ['Loisirs : 100 % du budget', 'Plus rien à dépenser cette période.']],
    ['going over with bills', 228, { upcoming: 40 }, ['Loisirs : dépassement prévu', 'Dépassement prévu de $18.00 avec les factures à venir.']],
    ['over', 290, {}, ['Loisirs : budget dépassé', 'Dépassé de $40.00 cette période.']],
    ['in English', 228, { language: 'en' }, ['Loisirs: 91% of budget', '$22.00 left for the next 13 days.']],
  ])('describes a category %s', (_, spent, options, expected) => {
    expect(textOf(spent, options)).toEqual(expected);
  });
});
