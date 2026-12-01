import { type AsyncResult, DateInterval, Id, Result } from '@holefeeder/shared/core';
import { DefaultSettings } from '@holefeeder/shared/core';
import { useEffect, useMemo, useState } from 'react';
import { AccountDetail } from '@/accounts/core/account-detail';
import { WatchAccountVariationUseCase } from '@/accounts/core/watch-account-variation/watch-account-variation-use-case';
import { useSettings } from '@/shared/presentation/core/use-settings';
import { useRepositories } from '@/shared/repositories/core/use-repositories';
import { useToday } from '@/shared/today/core/use-today';

export const useAccountDetail = (id: Id): AsyncResult<AccountDetail> => {
  const { accountRepository, flowRepository } = useRepositories();
  const settingsResult = useSettings();
  const [account, setAccount] = useState<AsyncResult<AccountDetail>>(Result.loading());

  const settings = settingsResult.isSuccess ? settingsResult.value : DefaultSettings;
  const asOf = useToday();

  const dateIntervalResult = useMemo(
    () => DateInterval.createFrom(asOf, 0, settings.effectiveDate, settings.intervalType, settings.frequency),
    [asOf, settings.effectiveDate, settings.intervalType, settings.frequency]
  );

  const useCase = useMemo(() => {
    if (!dateIntervalResult.isSuccess) {
      return null;
    }
    return WatchAccountVariationUseCase(id, dateIntervalResult.value, accountRepository, flowRepository);
  }, [id, dateIntervalResult, accountRepository, flowRepository]);

  useEffect(() => {
    if (!useCase) {
      return;
    }
    const unsubscribe = useCase.watchVariation(setAccount);
    return () => unsubscribe();
  }, [useCase]);

  if (!dateIntervalResult.isSuccess) {
    return Result.failure(dateIntervalResult.isFailure ? dateIntervalResult.errors : []);
  }

  return account;
};
