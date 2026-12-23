export interface Photo {
  /** The photo library's own ID, which starts with `ph://`. Also used to display the photo. */
  id: string;
  width: number;
  height: number;
  /** Milliseconds since 1970, when the photo has a date. */
  createdAt: number | null;
}
