// The "Data last updated" stamp at the top of the page.

import { STALE_AFTER_DAYS } from "./config.js";
import { esc } from "./format.js";

const DAY = 86400000;

/**
 * @param iso "2026-12-08" (date only) or a full ISO date-time such as "2026-12-08T14:05:00Z".
 * Date-only values are treated as UK calendar dates; date-times also show the UK time.
 */
export function updatedStampHtml(iso, now = new Date()) {
  const hasTime = iso.includes("T");
  const when = new Date(hasTime ? iso : iso + "T12:00:00Z");
  if (isNaN(when)) return null;
  const date = when.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/London" });
  const time = hasTime
    ? " at " + when.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" })
    : "";
  const todayUk = (d) => d.toLocaleDateString("en-CA", { timeZone: "Europe/London" });
  const days = Math.round((Date.parse(todayUk(now)) - Date.parse(todayUk(when))) / DAY);
  const ago = days <= 0 ? "today" : days == 1 ? "yesterday" : `${days} days ago`;
  const stale = days > STALE_AFTER_DAYS;
  return {
    className: "updated" + (stale ? " stale" : ""),
    html:
      `Data last updated <b><time datetime="${esc(iso)}">${date}${time}</time></b>` +
      `<span class="ago">${ago}${stale ? " · prices may have changed" : ""}</span>`,
  };
}
