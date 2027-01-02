import { DateOnly, Id } from '@holefeeder/shared/core';
import { type ComponentType } from 'react';

export type ExpenseNote = ComponentType<{ categoryId: Id; date: DateOnly; amount: number }>;
