// Both inputs are calendar dates (YYYY-MM-DD) in Sydney. UTC date-only arithmetic
// avoids adding or losing an hour across the daylight saving boundary.
export function canRefreshCover(release: string | null | undefined, today: string) {
  return !release || Date.parse(today) - Date.parse(release) <= 7 * 86_400_000
}
