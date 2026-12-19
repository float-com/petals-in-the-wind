// A calendar day has no offset. Applying the server zone to UTC midnight
// would move date-only values to the previous day west of Greenwich.
export function gameClock(locale: string, timeZone = 'Asia/Shanghai') {
  const options = { year: 'numeric', month: 'long', day: 'numeric' } as const
  const days = new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' })
  const dates = new Intl.DateTimeFormat(locale, { ...options, timeZone })
  const times = new Intl.DateTimeFormat(locale, { timeZone, hour: '2-digit', minute: '2-digit' })
  const instant = (value: string) => new Date(/^\d{4}-\d\d-\d\dT[\d:.]+$/.test(value) ? value + 'Z' : value)
  return {
    date: (value: string) => (value.length === 10 ? days : dates).format(instant(value)),
    time: (value: string) => times.format(instant(value)),
  }
}
