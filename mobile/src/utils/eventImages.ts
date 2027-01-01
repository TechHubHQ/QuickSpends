const EVENT_IMAGE_SOURCES: Record<string, number> = {
  birthday: require("../../assets/stitch/dinner.png"),
  marriage: require("../../assets/stitch/wedding.png"),
  anniversary: require("../../assets/stitch/wedding.png"),
  festival: require("../../assets/stitch/diwali.png"),
  travel: require("../../assets/stitch/goa.png"),
  other: require("../../assets/stitch/dinner.png"),
};

export function getEventImageSource(eventType?: string | null): number {
  return EVENT_IMAGE_SOURCES[eventType || "other"] || EVENT_IMAGE_SOURCES.other;
}
