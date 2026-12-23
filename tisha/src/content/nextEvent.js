/**
 * The one place to change event details. The home page and the events page both
 * read from here, and an event hides itself the day after it happens.
 *
 * To add an event, replace `null` below with something like this:
 *
 * const event = {
 *   date: '2027-03-06',
 *   title: "A Woman's Worth Book Signing",
 *   city: 'Austin, TX',
 *   details: `
 * Location: Venue name, street address, city
 *
 * Time: 10am - 2pm
 *
 * Come and get your copy signed!
 * `,
 * };
 */
const event = null;

const endOfDay = (date) => new Date(`${date}T23:59:59`);

export function getUpcomingEvent(candidate = event, now = new Date()) {
	return candidate && endOfDay(candidate.date) >= now ? candidate : null;
}

/** The next event, or null when there is none. Pages read events only through this. */
export function useUpcomingEvent() {
	return getUpcomingEvent();
}

export function formatEventDate(date, options) {
	return new Intl.DateTimeFormat('en-US', options).format(endOfDay(date));
}
