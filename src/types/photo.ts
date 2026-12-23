export interface Photo {
  id: string;
  /** A `ph://` photo library ID, or a bundled sample image. */
  source: string | number;
  width: number;
  height: number;
  /** Milliseconds since 1970, when the photo has a date. */
  createdAt: number | null;
}
