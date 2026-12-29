import { Result } from '@holefeeder/shared/core';
import { CapturePaymentCommand } from '@/flows/core/pending-payments/capture/capture-payment-command';
import { PendingPaymentsRepository } from '@/flows/core/pending-payments/pending-payments-repository';

export const CapturePaymentUseCase = (repository: PendingPaymentsRepository) => {
  const execute = async (capture: Record<string, unknown>): Promise<Result<void>> => {
    const command = CapturePaymentCommand.create(capture);
    if (command.isFailure) return command;

    return repository.save(command.value);
  };

  return { execute: execute };
};
