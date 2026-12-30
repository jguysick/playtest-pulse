import rubricData from './rubric.json';
import type { Rubric, Severity, SeverityOption } from './types';

/**
 * The one editable data file for words and weights is rubric.json.
 * Keep this module free of page code so the engine can be reused elsewhere.
 */
export const defaultRubric: Rubric = rubricData as Rubric;

export function getSeverityOption(
  severity: Severity,
  rubric: Rubric = defaultRubric,
): SeverityOption {
  const option = rubric.severities.find((item) => item.value === severity);
  if (!option) {
    throw new Error(`No label is configured for severity ${severity}.`);
  }
  return option;
}
