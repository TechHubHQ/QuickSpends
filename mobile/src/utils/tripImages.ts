const TRIP_IMAGE_FALLBACKS = [
  require("../../assets/stitch/coorg.png"),
  require("../../assets/stitch/jaipur.png"),
  require("../../assets/stitch/goa.png"),
];

export function getTripFallbackImage(tripId?: string | null): number {
  const index = Array.from(tripId || "").reduce((sum, character) => sum + character.charCodeAt(0), 0);
  return TRIP_IMAGE_FALLBACKS[index % TRIP_IMAGE_FALLBACKS.length];
}
