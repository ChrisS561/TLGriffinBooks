import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from './App';
import SubscribeForm from './Components/SubscribeButtonDisplay/SubscribeButtonFormControl';
import { fetchEvent, formatEventDate, getUpcomingEvent } from './content/nextEvent';

vi.mock('./Firebase/Firebase', () => ({ auth: {}, storage: {}, db: {} }));
vi.mock('firebase/auth', () => ({}));
vi.mock('firebase/firestore', () => ({}));
vi.mock('firebase/storage', () => ({}));

afterEach(cleanup);

const openPage = (path) =>
	render(
		<MemoryRouter initialEntries={[path]}>
			<App />
		</MemoryRouter>
	);

const mockServer = (ok, body) => {
	global.fetch = vi.fn().mockResolvedValue({ ok, json: async () => body });
};
const lastBody = () => JSON.parse(global.fetch.mock.calls[0][1].body);

test('unknown addresses show a not found page', () => {
	openPage('/no-such-page');
	expect(screen.getByText('Page not found')).toBeTruthy();
});

test('an event shows through its own day, then hides itself', () => {
	const event = { date: '2027-03-06' };
	expect(getUpcomingEvent(event, new Date('2027-03-06T20:00:00'))).toBe(event);
	expect(getUpcomingEvent(event, new Date('2027-03-07T00:00:01'))).toBeNull();
	expect(getUpcomingEvent(null)).toBeNull();
	expect(formatEventDate('2027-03-06', { month: 'short', day: 'numeric' })).toBe('Mar 6');
});

test('the events page shows the saved event, and copes when there is none', async () => {
	const value = (stringValue) => ({ stringValue });
	const fields = { date: value('2999-03-06'), title: value('Spring signing'), city: value('Austin, TX'), details: value('10am') };
	mockServer(true, [{ found: { fields } }]);
	openPage('/upcoming-events');
	expect((await screen.findAllByText(/Spring signing/)).length).toBeGreaterThan(0);
	mockServer(true, [{ missing: 'site/nextEvent' }]);
	expect(await fetchEvent()).toBeNull();
	mockServer(false, {});
	expect(await fetchEvent()).toBeNull();
	global.fetch = vi.fn().mockRejectedValue(new Error('offline'));
	expect(await fetchEvent()).toBeNull();
});

const fillForm = () => {
	fireEvent.change(screen.getByLabelText(/First Name/), { target: { value: 'Ann' } });
	fireEvent.change(screen.getByLabelText(/Last Name/), { target: { value: 'Reader' } });
	fireEvent.change(screen.getByLabelText(/email/), { target: { value: 'ann@example.com' } });
	fireEvent.click(screen.getByRole('button', { name: 'SUBSCRIBE' }));
};

test('signing up tells the visitor it worked', async () => {
	mockServer(true, { success: true });
	render(<SubscribeForm />);
	fillForm();
	await screen.findByText(/on the list/);
	expect(lastBody()).toEqual({ firstname: 'Ann', lastname: 'Reader', email: 'ann@example.com' });
});

test('signing up shows the error when the server refuses', async () => {
	mockServer(false, { success: false, error: 'Too many attempts.' });
	render(<SubscribeForm />);
	fillForm();
	await screen.findByText('Too many attempts.');
});

test('an unsubscribe link sends its signature, not an email address', async () => {
	mockServer(true, { success: true });
	openPage('/unsubscribe?id=abc&token=xyz');
	fireEvent.click(await screen.findByRole('button', { name: 'Unsubscribe' }));
	await waitFor(() => expect(screen.getByText(/You're unsubscribed/)).toBeTruthy());
	expect(lastBody()).toEqual({ id: 'abc', token: 'xyz' });
});
