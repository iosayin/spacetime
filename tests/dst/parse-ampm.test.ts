import test from 'tape'
import spacetime from '../_lib/index.ts'

// 2am (or 1am, in London) is skipped on these days, but the same hour in the afternoon is not
const cases = [
  ['America/New_York', '2027-03-14 2:30pm', '2027-03-14T14:30:00.000-04:00'],
  ['America/New_York', '3/14/2027, 2:30:15 PM', '2027-03-14T14:30:15.000-04:00'],
  ['America/New_York', 'March 14 2027 2:00pm', '2027-03-14T14:00:00.000-04:00'],
  ['America/New_York', '2027-03-14 2pm', '2027-03-14T14:00:00.000-04:00'],
  ['Europe/London', '28 March 2027 1:30pm', '2027-03-28T13:30:00.000+01:00'],
  ['Europe/Paris', 'March 28 2027 2:30pm', '2027-03-28T14:30:00.000+02:00'],
  ['Australia/Sydney', 'October 3 2027 2:30pm', '2027-10-03T14:30:00.000+11:00']
]

// Pin the transition rules so future timezone-data updates do not move the gaps.
const pinZones = (t: test.Test) => {
  const clock = spacetime(null, 'UTC')
  const original = clock.timezones
  clock.timezones = {
    ...original,
    'america/new_york': { offset: -4, hem: 'n', dst: '03/14:02->11/07:02' },
    'europe/london': { offset: 1, hem: 'n', dst: '03/28:01->10/31:02' },
    'europe/paris': { offset: 2, hem: 'n', dst: '03/28:02->10/31:03' },
    'australia/sydney': { offset: 10, hem: 's', dst: '04/04:03->10/03:02' }
  }
  t.teardown(() => {
    clock.timezones = original
  })
}

test('parse an afternoon time on a day that skips the same morning hour', (t) => {
  pinZones(t)
  for (const [zone, input, expected] of cases) {
    t.equal(spacetime(input, zone).iso(), expected, `${input} in ${zone}`)
  }
  t.end()
})

test('12am and 12pm stay on the day with a skipped hour', (t) => {
  pinZones(t)
  const tz = 'America/New_York'
  t.equal(spacetime('2027-03-14 12:30am', tz).iso(), '2027-03-14T00:30:00.000-05:00', '12:30am')
  t.equal(spacetime('2027-03-14 12am', tz).iso(), '2027-03-14T00:00:00.000-05:00', '12am')
  t.equal(spacetime('2027-03-14 12:30pm', tz).iso(), '2027-03-14T12:30:00.000-04:00', '12:30pm')
  t.equal(spacetime('2027-03-14 12pm', tz).iso(), '2027-03-14T12:00:00.000-04:00', '12pm')
  t.end()
})
