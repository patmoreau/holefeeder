import { type AsyncResult, Money } from '@holefeeder/shared/core';
import { Settings } from '@holefeeder/shared/core';
import { AbstractPowerSyncDatabase } from '@powersync/common';
import { watchQuery } from '@/shared/persistence/watch-query';
import { SummaryData } from '@/summary/core/summary-data';
import { SummaryRepository } from '@/summary/core/summary-repository';

type SummaryDataRow = {
  type: string;
  date: string;
  total: number;
};

export const SummaryRepositoryInPowersync = (db: AbstractPowerSyncDatabase): SummaryRepository => {
  const watch = (onDataChange: (result: AsyncResult<SummaryData[]>) => void, _settings: Settings) =>
    watchQuery<SummaryDataRow, SummaryData>(
      db,
      `
        SELECT
          c.type,
          t.date,
          SUM(t.amount) as total
        FROM transactions t
               INNER JOIN (
          SELECT id, type
          FROM categories
          WHERE system = 0
        ) c ON c.id = t.category_id
        GROUP BY c.type, t.date
        `,
      [],
      (row) =>
        SummaryData.valid({
          type: row.type,
          date: row.date,
          total: Money.fromCents(row.total),
        }),
      onDataChange,
      'watchDashboard'
    );

  return {
    watch: watch,
  };
};
