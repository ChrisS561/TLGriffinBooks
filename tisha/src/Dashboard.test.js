import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { deleteDoc, getDoc, setDoc } from 'firebase/firestore';
import Dashboard from './Components/Dashboard/Dashboard';

vi.mock('./Firebase/Firebase', () => ({ auth: {}, storage: {}, db: {} }));
vi.mock('firebase/auth', () => ({
	onAuthStateChanged: (_auth, tell) => {
		tell({ uid: 'admin' });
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
vi.mock('firebase/storage', () => ({}));

const event = { date: '2999-03-06', title: 'Spring signing', city: 'Austin, TX', details: '10am' };
const saved = (data) => getDoc.mockResolvedValue({ exists: () => Boolean(data), data: () => data });
const openEvent = async () => {
	render(<Dashboard />, { wrapper: MemoryRouter });
	fireEvent.click(screen.getByRole('button', { name: 'Event' }));
	await screen.findByLabelText('Event name');
};
const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const clickSave = () => fireEvent.click(screen.getByRole('button', { name: 'Save event' }));

beforeEach(() => vi.clearAllMocks());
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
	expect(screen.getByText(/fill in every box/)).toBeTruthy();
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
