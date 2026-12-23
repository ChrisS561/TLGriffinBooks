import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { onAuthStateChanged, sendPasswordResetEmail, signInWithEmailAndPassword } from 'firebase/auth';
import SignIn from './Components/Login/Signin';

vi.mock('./Firebase/Firebase', () => ({ auth: {} }));
vi.mock('firebase/auth', () => ({
	onAuthStateChanged: vi.fn(),
	sendPasswordResetEmail: vi.fn(),
	signInWithEmailAndPassword: vi.fn(),
}));

window.scrollTo = vi.fn();

let tell;
beforeEach(() => {
	vi.resetAllMocks();
	onAuthStateChanged.mockImplementation((_auth, listener) => {
		tell = listener;
		return () => {};
	});
	render(
		<MemoryRouter initialEntries={['/signin']}>
			<Routes>
				<Route path="/signin" element={<SignIn />} />
				<Route path="/dashboard" element={<p>The dashboard</p>} />
			</Routes>
		</MemoryRouter>
	);
});
afterEach(cleanup);

const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const click = (name) => fireEvent.click(screen.getByRole('button', { name }));
const signIn = () => {
	type('Email address', ' tisha@example.com ');
	type('Password', ' secret ');
	click('Sign in');
};

test('empty boxes and a bad email are explained without asking Firebase', () => {
	click('Sign in');
	expect(screen.getByText('Please enter your email address.')).toBeTruthy();
	expect(screen.getByText('Please enter your password.')).toBeTruthy();
	type('Email address', 'tisha');
	click('Sign in');
	expect(screen.getByText(/enter a full email address/)).toBeTruthy();
	expect(signInWithEmailAndPassword).not.toHaveBeenCalled();
});

test.each([
	['auth/invalid-credential', /don.t match/],
	['auth/wrong-password', /don.t match/],
	['auth/user-not-found', /don.t match/],
	['auth/too-many-requests', /Too many attempts/],
	['auth/network-request-failed', /check your internet/],
	['auth/internal-error', /Signing in didn.t work/],
])('%s gets a clear message and keeps what was typed', async (code, message) => {
	vi.spyOn(console, 'error').mockImplementation(() => {});
	signInWithEmailAndPassword.mockRejectedValue({ code });
	signIn();
	expect((await screen.findByRole('alert')).textContent).toMatch(message);
	expect(screen.getByLabelText('Password').value).toBe(' secret ');
	expect(screen.getByRole('button', { name: 'Sign in' }).disabled).toBe(false);
});

test('signing in opens the dashboard, with the password sent exactly as typed', async () => {
	signInWithEmailAndPassword.mockImplementation(async () => tell({ uid: 'admin' }));
	signIn();
	await screen.findByText('The dashboard');
	expect(signInWithEmailAndPassword).toHaveBeenCalledWith({}, 'tisha@example.com', ' secret ');
});

test('the password can be shown', () => {
	expect(screen.getByLabelText('Password').type).toBe('password');
	fireEvent.click(screen.getByLabelText('Show password'));
	expect(screen.getByLabelText('Password').type).toBe('text');
});

test('a password reset gives the same answer whether or not the account exists', async () => {
	type('Email address', 'tisha@example.com');
	click('Forgot your password?');
	expect(screen.getByLabelText('Email address').value).toBe('tisha@example.com');
	sendPasswordResetEmail.mockRejectedValueOnce({ code: 'auth/network-request-failed' });
	click('Send the link');
	await screen.findByText(/check your internet/);
	sendPasswordResetEmail.mockRejectedValueOnce({ code: 'auth/user-not-found' });
	click('Send the link');
	await screen.findByText(/If tisha@example.com has an account/);
	click('Back to sign in');
	expect(screen.getByLabelText('Password')).toBeTruthy();
});
