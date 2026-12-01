import { AsyncResult, Logger, Result } from '@holefeeder/shared/core';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ApiConfig } from '@/shared/api/api-config';
import { usersApi } from '@/shared/api/users-api';
import { useAuth } from '@/shared/auth/core/use-auth';
import { AppStorage } from '@/shared/persistence/app-storage';
import { CheckRegistrationUseCase } from '@/user-registration/core/check-registration/check-registration-use-case';
import { RegistrationStatus, RegistrationStatuses } from '@/user-registration/core/registration-status';

const logger = Logger.create('use-registration-status');

const REGISTERED_USER_KEY = 'registration_registered_user';

export type RegistrationState = {
  status: AsyncResult<RegistrationStatus>;
  recheck: () => void;
};

type CheckedStatus = {
  userId: string;
  attempt: number;
  apiConfig: ApiConfig;
  result: AsyncResult<RegistrationStatus>;
};

export const useRegistrationStatus = (apiConfig: ApiConfig, storage: AppStorage): RegistrationState => {
  const authenticationState = useAuth();
  const userId = authenticationState.user?.sub;

  // The authentication provider builds a fresh state object on every render. Holding
  // it in a ref keeps the check keyed on who the caller is, not on React's render
  // cadence — depending on the object directly would re-hit the API each render.
  const authenticationRef = useRef(authenticationState);
  useLayoutEffect(() => {
    authenticationRef.current = authenticationState;
  });

  const [checked, setChecked] = useState<CheckedStatus | undefined>(undefined);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!userId) {
      return;
    }

    let cancelled = false;

    const useCase = CheckRegistrationUseCase(usersApi(authenticationRef.current, apiConfig));
    useCase.execute().then((result) => {
      if (cancelled) {
        return;
      }
      if (result.isFailure) {
        logger.error('Could not determine registration status', result.errors);
      } else if (result.value === RegistrationStatuses.registered) {
        storage.setString(REGISTERED_USER_KEY, userId);
      } else {
        storage.remove(REGISTERED_USER_KEY);
      }
      setChecked({ userId: userId, attempt: attempt, apiConfig: apiConfig, result: result });
    });

    return () => {
      cancelled = true;
    };
  }, [apiConfig, attempt, storage, userId]);

  const recheck = () => setAttempt((previous) => previous + 1);

  const current =
    checked && checked.userId === userId && checked.attempt === attempt && checked.apiConfig === apiConfig ? checked.result : Result.loading();
  const remembered = !!userId && storage.getString(REGISTERED_USER_KEY) === userId;
  const status = remembered && !current.isSuccess ? Result.success(RegistrationStatuses.registered) : current;

  return {
    status: status,
    recheck: recheck,
  };
};
