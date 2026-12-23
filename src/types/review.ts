export type Decision = 'keep' | 'delete';

export interface SavedDecision {
  decision: Decision;
  /** The cleanup round it was made in. */
  round: number;
}

export interface SavedReview {
  /** By photo ID. A photo without an entry has not been reviewed. */
  decisions: ReadonlyMap<string, SavedDecision>;
  round: number;
  /** Photos deleted in the current round. */
  roundDeleted: number;
}
