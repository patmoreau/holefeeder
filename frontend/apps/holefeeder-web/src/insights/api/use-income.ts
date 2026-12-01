import { today } from '@holefeeder/shared/core';
import { useApiQuery } from '@/shared/api/use-api-query';
import { Breakdown } from '../domain/breakdown';

export const useIncome = () => useApiQuery(`/api/v2/insights/income?asOfDate=${today()}`, Breakdown.valid);
