import { useEffect, useState } from 'react';

/**
 * The next event. Tisha edits it on the dashboard's Event screen, which saves it
 * to Firestore. The public pages read it with a plain request, so visitors don't
 * have to download the Firebase code.
 *
 * An event is { date: 'YYYY-MM-DD', title, city, details }, and it hides itself
 * the day after it happens.
 */
export const EVENT_PATH = ['site', 'nextEvent'];
export const EVENT_FIELDS = ['date', 'title', 'city', 'details'];

const DATABASE = `projects/${process.env.REACT_APP_PROJECT_ID}/databases/(default)/documents`;

const endOfDay = (date) => new Date(`${date}T23:59:59`);

export function getUpcomingEvent(event, now = new Date()) {
	return event?.date && endOfDay(event.date) >= now ? event : null;
}

export function formatEventDate(date, options) {
	return new Intl.DateTimeFormat('en-US', options).format(endOfDay(date));
}

/** Returns null when there is no event, or when it can't be loaded. */
export async function fetchEvent() {
	try {
		// Asking this way answers normally when there is no event, instead of with a 404 error.
		const response = await fetch(
			`https://firestore.googleapis.com/v1/${DATABASE}:batchGet?key=${process.env.REACT_APP_API_KEY}`,
			{
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ documents: [`${DATABASE}/${EVENT_PATH.join('/')}`] }),
			}
		);
		if (!response.ok) return null;
		const [{ found }] = await response.json();
		if (!found) return null;
		return Object.fromEntries(
			EVENT_FIELDS.map((name) => [name, found.fields?.[name]?.stringValue ?? ''])
		);
	} catch {
		return null;
	}
}

/** The upcoming event, or null. Null at first, while it loads. */
export function useUpcomingEvent() {
	const [event, setEvent] = useState(null);
	useEffect(() => {
		let current = true;
		fetchEvent().then((loaded) => current && setEvent(getUpcomingEvent(loaded)));
		return () => {
			current = false;
		};
	}, []);
	return event;
}
