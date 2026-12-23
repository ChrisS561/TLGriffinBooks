import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from './App';
import SubscribeForm from './Components/SubscribeForm';
import { fetchEvent, formatEventDate, getUpcomingEvent } from './content/nextEvent';

vi.mock('./Firebase/Firebase', () => ({ auth: {}, storage: {}, db: {} }));
vi.mock('firebase/auth', () => ({}));
vi.mock('firebase/firestore', () => ({}));
vi.mock('firebase/storage', () => ({}));

afterEach(cleanup);

window.scrollTo = vi.fn();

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

test('every public page opens with its heading and the signup form', () => {
	const pages = {
		'/': /A Woman.s Worth/,
		'/about': 'T.L. Griffin',
		'/a-womans-worth': /A Woman.s Worth/,
		'/preview': /A Woman.s Worth/,
		'/upcoming-events': 'Upcoming events',
		'/success': 'Thank you!',
		'/failed': /Payment didn.t go through/,
	};
	Object.entries(pages).forEach(([path, heading]) => {
		const { unmount } = openPage(path);
		expect(screen.getByRole('heading', { level: 1, name: heading })).toBeTruthy();
		expect(screen.getByRole('button', { name: 'Subscribe' })).toBeTruthy();
		unmount();
	});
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
	fireEvent.change(screen.getByLabelText(/First name/), { target: { value: 'Ann' } });
	fireEvent.change(screen.getByLabelText(/Last name/), { target: { value: 'Reader' } });
	fireEvent.change(screen.getByLabelText(/Email/), { target: { value: 'ann@example.com' } });
	fireEvent.click(screen.getByRole('button', { name: 'Subscribe' }));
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
	await waitFor(() => expect(screen.getByRole('heading', { name: /You.re unsubscribed/ })).toBeTruthy());
	expect(lastBody()).toEqual({ id: 'abc', token: 'xyz' });
});

test('a refused unsubscribe link asks for the email, but a lost connection keeps the link', async () => {
	global.fetch = vi.fn().mockRejectedValue(new Error('offline'));
	openPage('/unsubscribe?id=abc&token=xyz');
	const click = () => fireEvent.click(screen.getByRole('button', { name: 'Unsubscribe' }));
	click();
	await screen.findByText(/Could not reach the server/);
	expect(screen.queryByLabelText('Email address')).toBeNull();
	global.fetch = vi.fn().mockResolvedValue({ ok: false, status: 400, json: async () => ({ error: 'Not valid.' }) });
	click();
	await screen.findByLabelText('Email address');
	click();
	expect(screen.getByText('Please enter your email address.')).toBeTruthy();
	expect(global.fetch).toHaveBeenCalledTimes(1);
});

test('the signup form explains each mistake and moves to the first one', () => {
	global.fetch = vi.fn();
	render(<SubscribeForm />);
	fireEvent.change(screen.getByLabelText('First name'), { target: { value: 'Ann' } });
	fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'ann@example' } });
	fireEvent.click(screen.getByRole('button', { name: 'Subscribe' }));
	expect(screen.getByText('Please enter your last name.')).toBeTruthy();
	expect(screen.getByText(/enter a full email address/)).toBeTruthy();
	const lastName = screen.getByLabelText('Last name');
	expect(document.activeElement).toBe(lastName);
	expect(lastName.getAttribute('aria-invalid')).toBe('true');
	expect(screen.getByLabelText('First name').getAttribute('aria-invalid')).toBe('false');
	fireEvent.change(lastName, { target: { value: 'Reader' } });
	expect(screen.queryByText('Please enter your last name.')).toBeNull();
	expect(global.fetch).not.toHaveBeenCalled();
});

test('each page has its own title', () => {
	openPage('/upcoming-events').unmount();
	expect(document.title).toBe('Upcoming events | T.L. Griffin');
	openPage('/');
	expect(document.title).toMatch(/Author of A Woman's Worth/);
});

test('a doubtful signup is asked to confirm by email', async () => {
	mockServer(true, { success: true, confirm: true });
	render(<SubscribeForm />);
	fillForm();
	await screen.findByText(/open the email we just sent to ann@example.com/);
});

test('the confirmation page waits for a click', async () => {
	mockServer(true, { success: true });
	openPage('/confirm?data=abc&token=xyz');
	expect(global.fetch).not.toHaveBeenCalled();
	fireEvent.click(screen.getByRole('button', { name: 'Confirm my email' }));
	await screen.findByText(/on the list/);
	expect(global.fetch.mock.calls[0][0]).toMatch(/\/confirm$/);
	expect(lastBody()).toEqual({ data: 'abc', token: 'xyz' });
});
