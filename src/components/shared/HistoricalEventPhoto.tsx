import type { HistoricalEventPhoto as Photo } from "@/lib/historicalEventPhotos";

export default function HistoricalEventPhoto({ photo, thumbnail = false, eager = false }: {
  photo: Photo;
  thumbnail?: boolean;
  eager?: boolean;
}) {
  return <img
    src={thumbnail ? photo.small : photo.src}
    srcSet={`${photo.small} 480w, ${photo.src} ${photo.width}w`}
    sizes={thumbnail ? "(max-width: 767px) 90vw, 220px" : "(max-width: 1023px) 90vw, 560px"}
    width={photo.width}
    height={photo.height}
    alt={photo.alt}
    loading={eager ? "eager" : "lazy"}
    decoding="async"
    className="block h-auto w-full rounded-lg object-contain"
  />;
}
