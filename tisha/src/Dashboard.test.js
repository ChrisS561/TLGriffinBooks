import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { deleteDoc, getDoc, getDocs, setDoc } from 'firebase/firestore';
import { deleteObject, listAll, uploadBytes } from 'firebase/storage';
import Dashboard from './Components/Dashboard/Dashboard';

const ADMIN = 'c51rsI0jJuSD5rXpnLMyL3BQurJ2';
const account = vi.hoisted(() => ({ uid: '' }));

vi.mock('./Firebase/Firebase', () => ({
	auth: { currentUser: { email: 'admin@example.com', getIdToken: async () => 'token' } },
	storage: {},
	db: {},
}));
vi.mock('firebase/auth', () => ({
	onAuthStateChanged: (_auth, tell) => {
		tell({ uid: account.uid, email: 'reader@example.com' });
		return () => {};
	},
	signOut: vi.fn(),
}));
vi.mock('firebase/firestore', () => ({
	collection: vi.fn(),
	deleteDoc: vi.fn(async () => {}),
	doc: (_db, ...path) => path.join('/'),
	getDoc: vi.fn(),
	getDocs: vi.fn(),
	setDoc: vi.fn(async () => {}),
}));
vi.mock('firebase/storage', () => ({
	deleteObject: vi.fn(async () => {}),
	getDownloadURL: vi.fn(async () => 'https://example.com/picture'),
	listAll: vi.fn(async () => ({ items: [] })),
	ref: (_storage, path) => path,
	uploadBytes: vi.fn(async () => {}),
}));

// The real grid draws only the rows that fit on screen, and the test browser has no size.
vi.mock('@mui/x-data-grid', () => ({
	DataGrid: ({ rows, columns }) =>
		rows.map((row) => (
			<div key={row.id}>
				{columns.map((column) => (
					<span key={column.field}>{column.renderCell ? column.renderCell({ row }) : row[column.field]}</span>
				))}
			</div>
		)),
}));

const event = { date: '2999-03-06', title: 'Spring signing', city: 'Austin, TX', details: '10am' };
const saved = (data) => getDoc.mockResolvedValue({ exists: () => Boolean(data), data: () => data });
const openScreen = (name) => {
	render(<Dashboard />, { wrapper: MemoryRouter });
	goTo(name);
};
const goTo = (name) => fireEvent.click(screen.getByRole('button', { name }));
const openEvent = async () => {
	openScreen('Event');
	await screen.findByLabelText('Event name');
};
const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const clickSave = () => fireEvent.click(screen.getByRole('button', { name: 'Save event' }));

beforeEach(() => {
	vi.clearAllMocks();
	localStorage.clear();
	account.uid = ADMIN;
});
afterEach(cleanup);

test('Tisha can add an event', async () => {
	saved(null);
	await openEvent();
	expect(screen.getByText(/no upcoming events/)).toBeTruthy();
	type('Date', event.date);
	type('Event name', ` ${event.title} `);
	type('City', event.city);
	type('Details', event.details);
	clickSave();
	await screen.findByText(/on the website now/);
	expect(setDoc).toHaveBeenCalledWith('site/nextEvent', event);
	expect(screen.getByText(/showing "Spring signing" on Wednesday, March 6, 2999/)).toBeTruthy();
});

test('an unfinished or past event is not saved', async () => {
	saved(null);
	await openEvent();
	clickSave();
	expect(screen.getByText('Please choose a date.')).toBeTruthy();
	expect(screen.getByText('Please enter the event name.')).toBeTruthy();
	expect(document.activeElement).toBe(screen.getByLabelText('Date'));
	type('Date', '2020-01-01');
	type('Event name', 'Old');
	type('City', 'Austin');
	type('Details', '10am');
	clickSave();
	expect(screen.getByText(/already passed/)).toBeTruthy();
	expect(setDoc).not.toHaveBeenCalled();
});

test('a failed save says so and keeps what was typed', async () => {
	saved(event);
	setDoc.mockRejectedValueOnce(new Error('denied'));
	vi.spyOn(console, 'error').mockImplementation(() => {});
	await openEvent();
	type('City', 'Dallas, TX');
	clickSave();
	await screen.findByText(/did not save/);
	expect(screen.getByLabelText('City').value).toBe('Dallas, TX');
});

test('removing an event asks first', async () => {
	saved(event);
	await openEvent();
	const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
	fireEvent.click(screen.getByRole('button', { name: 'Remove event' }));
	expect(deleteDoc).not.toHaveBeenCalled();
	fireEvent.click(screen.getByRole('button', { name: 'Remove event' }));
	await waitFor(() => expect(deleteDoc).toHaveBeenCalledWith('site/nextEvent'));
	expect(confirm).toHaveBeenCalledTimes(2);
});

test('another account sees that it has no access', () => {
	account.uid = 'someone-else';
	render(<Dashboard />, { wrapper: MemoryRouter });
	expect(screen.getByText(/reader@example.com is signed in, but only/)).toBeTruthy();
	expect(screen.queryByRole('button', { name: 'Subscribers' })).toBeNull();
});

const writeNewsletter = () => {
	type('Greeting', 'Dear Readers');
	type('Subject', 'News');
	type('Message', 'Hello');
};
const lastBody = () => JSON.parse(global.fetch.mock.calls[0][1].body);
const answer = (ok, body) => {
	global.fetch = vi.fn().mockResolvedValue({ ok, json: async () => body });
};

test('an unfinished newsletter is not sent', () => {
	global.fetch = vi.fn();
	const confirm = vi.spyOn(window, 'confirm');
	openScreen('Create Newsletter');
	type('Greeting', '   ');
	type('Image link (optional)', 'cover.jpg');
	fireEvent.click(screen.getByRole('button', { name: 'Send to everyone' }));
	expect(screen.getByText(/enter a greeting/)).toBeTruthy();
	expect(screen.getByText('Please enter a subject.')).toBeTruthy();
	expect(screen.getByText(/starts with https/)).toBeTruthy();
	expect(screen.getByText('Please write a message.')).toBeTruthy();
	expect(confirm).not.toHaveBeenCalled();
	expect(global.fetch).not.toHaveBeenCalled();
});

test('a test newsletter never uses the address that emails everyone', async () => {
	answer(true, { success: true, to: 'temp@example.com' });
	openScreen('Create Newsletter');
	writeNewsletter();
	const sendTest = () => fireEvent.click(screen.getByRole('button', { name: 'Send test' }));
	expect(screen.getByLabelText('Send test to').value).toBe('admin@example.com');
	type('Send test to', 'temp');
	sendTest();
	expect(screen.getByText(/enter a full email address/)).toBeTruthy();
	expect(global.fetch).not.toHaveBeenCalled();
	type('Send test to', ' temp@example.com ');
	fireEvent.keyDown(screen.getByLabelText('Send test to'), { key: 'Enter' });
	await screen.findByText(/on its way to temp@example.com/);
	expect(lastBody()).toEqual({ name: 'Dear Readers', subject: 'News', image: '', message: 'Hello', to: 'temp@example.com' });
	expect(global.fetch).toHaveBeenCalledTimes(1);
	expect(global.fetch.mock.calls[0][0]).toMatch(/\/newsletter\/test$/);
	expect(screen.getByLabelText('Message').value).toBe('Hello');
});

test('the draft survives leaving the screen and a failed send, and clears once sent', async () => {
	vi.spyOn(window, 'confirm').mockReturnValue(true);
	openScreen('Create Newsletter');
	writeNewsletter();
	goTo('Home');
	goTo('Create Newsletter');
	expect(screen.getByLabelText('Message').value).toBe('Hello');
	const send = () => fireEvent.click(screen.getByRole('button', { name: 'Send to everyone' }));
	answer(false, { error: 'The newsletter was not sent.' });
	send();
	await screen.findByText('The newsletter was not sent.');
	expect(screen.getByLabelText('Message').value).toBe('Hello');
	answer(true, { success: true, sent: 2, failed: 0 });
	send();
	await screen.findByText(/on its way to 2 subscribers/);
	expect(screen.getByLabelText('Message').value).toBe('');
});

test('only pictures under 5 MB are uploaded', async () => {
	openScreen('Images');
	const pick = (name, mime, size = 10) => {
		const file = new File(['x'], name, { type: mime });
		Object.defineProperty(file, 'size', { value: size });
		fireEvent.change(screen.getByLabelText('Picture'), { target: { files: [file] } });
	};
	pick('notes.pdf', 'application/pdf');
	expect(screen.getByText(/notes.pdf can.t be used/)).toBeTruthy();
	pick('huge.png', 'image/png', 6 * 1024 * 1024);
	expect(screen.getByText(/huge.png is too large/)).toBeTruthy();
	expect(uploadBytes).not.toHaveBeenCalled();
	pick('cover.png', 'image/png');
	await screen.findByText('cover.png is uploaded.');
});

test('removing a picture asks first, and says when it fails', async () => {
	vi.spyOn(console, 'error').mockImplementation(() => {});
	listAll.mockResolvedValueOnce({ items: [{ fullPath: 'images/old.png', name: 'old.png' }] });
	vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValue(true);
	openScreen('Images');
	const remove = async () => fireEvent.click(await screen.findByRole('button', { name: 'Remove old.png' }));
	await remove();
	expect(deleteObject).not.toHaveBeenCalled();
	deleteObject.mockRejectedValueOnce(new Error('denied'));
	await remove();
	await screen.findByText(/old.png was not removed/);
	await remove();
	await screen.findByText('old.png is removed.');
	expect(deleteObject).toHaveBeenLastCalledWith('images/old.png');
	expect(screen.queryByRole('button', { name: 'Remove old.png' })).toBeNull();
});

test('removing a repeated subscriber says that the other entry stays', async () => {
	const people = { a: 'ann@example.com', b: 'Ann@example.com ', c: 'bob@example.com' };
	getDocs.mockResolvedValue({
		docs: Object.entries(people).map(([id, email]) => ({ id, data: () => ({ email }) })),
	});
	const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
	openScreen('Subscribers');
	fireEvent.click(await screen.findByRole('button', { name: 'Remove ann@example.com' }));
	expect(confirm.mock.lastCall[0]).toMatch(/on the list 2 times/);
	await screen.findByText('2 subscribers');
	expect(deleteDoc).toHaveBeenCalledWith('users/a');
	fireEvent.click(screen.getByRole('button', { name: 'Remove Ann@example.com' }));
	expect(confirm.mock.lastCall[0]).toMatch(/^Remove Ann@example.com/);
});
