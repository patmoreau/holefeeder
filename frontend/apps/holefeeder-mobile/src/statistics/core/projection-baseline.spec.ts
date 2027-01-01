import { ProjectionBaseline, ProjectionBaselines } from './projection-baseline';

describe('ProjectionBaseline', () => {
  it.each(['average', 'lastPeriod'])('restores the stored %s choice', (stored) => {
    expect(ProjectionBaseline.restore(stored)).toBe(stored);
  });

  it.each([undefined, null, '', 'median'])('falls back to the average for %p', (stored) => {
    expect(ProjectionBaseline.restore(stored)).toBe(ProjectionBaselines.average);
  });
});
