import photos from "@/content/historicalEventPhotos.json";
import { isPastEvent, type EventItem } from "@/lib/events";

export type HistoricalEventPhoto = {
  src: string;
  small: string;
  width: number;
  height: number;
  alt: string;
};

// Owner-approved images are assigned to one specific completed edition.
// Never reuse an archive photograph as an upcoming event's image.
export function getHistoricalEventPhotos(event: EventItem): HistoricalEventPhoto[] {
  return isPastEvent(event) ? (photos as Record<string, HistoricalEventPhoto[]>)[String(event.id)] ?? [] : [];
}
