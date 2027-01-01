export const ProjectionBaselines = {
  average: 'average',
  lastPeriod: 'lastPeriod',
} as const;

export type ProjectionBaseline = (typeof ProjectionBaselines)[keyof typeof ProjectionBaselines];

const restore = (stored: string | null | undefined): ProjectionBaseline =>
  Object.values(ProjectionBaselines).find((baseline) => baseline === stored) ?? ProjectionBaselines.average;

export const ProjectionBaseline = {
  restore: restore,
};
