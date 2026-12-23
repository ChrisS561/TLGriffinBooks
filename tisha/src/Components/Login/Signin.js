import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { onAuthStateChanged, sendPasswordResetEmail, signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../../Firebase/Firebase';
import useForm from '../../useForm';
import { email, required } from '../../validation';
import Field from '../Field';
import Layout from '../Layout';

// Firebase uses several codes for a wrong email or password. They all get the same message,
// so this page can't be used to find out which email addresses have an account.
const WRONG_LOGIN =
	'That email and password don’t match. Check both and try again, or reset your password below.';
const MESSAGES = {
	'auth/invalid-credential': WRONG_LOGIN,
	'auth/invalid-login-credentials': WRONG_LOGIN,
	'auth/wrong-password': WRONG_LOGIN,
	'auth/user-not-found': WRONG_LOGIN,
	'auth/user-disabled': WRONG_LOGIN,
	'auth/invalid-email': 'Please enter a full email address, like name@example.com.',
	'auth/network-request-failed': 'Could not connect. Please check your internet and try again.',
	'auth/too-many-requests':
		'Too many attempts. Please wait a few minutes and try again, or reset your password below.',
};

function explain(error, fallback) {
	if (!MESSAGES[error.code]) console.error(error);
	return MESSAGES[error.code] || fallback;
}

const passwordRule = (value) => (value ? '' : 'Please enter your password.');

function SignInForm({ startEmail, onForgot }) {
	const { values, errors, change, validate } = useForm(
		{ email: startEmail, password: '' },
		{ email, password: passwordRule }
	);
	const [showPassword, setShowPassword] = useState(false);
	const [sending, setSending] = useState(false);
	const [failure, setFailure] = useState('');

	const handleSubmit = async (event) => {
		event.preventDefault();
		if (sending) return;
		setFailure('');
		if (!validate(event.currentTarget)) return;
		setSending(true);
		try {
			// The page moves on by itself once Firebase reports the sign-in.
			await signInWithEmailAndPassword(auth, values.email.trim(), values.password);
		} catch (error) {
			setFailure(explain(error, 'Signing in didn’t work. Please try again in a moment.'));
			setSending(false);
		}
	};

	return (
		<>
			<h1>Sign in</h1>
			<form className="form" noValidate onSubmit={handleSubmit}>
				<Field
					label="Email address"
					name="email"
					type="email"
					autoComplete="username"
					value={values.email}
					onChange={change}
					error={errors.email}
				/>
				<Field
					label="Password"
					name="password"
					type={showPassword ? 'text' : 'password'}
					autoComplete="current-password"
					value={values.password}
					onChange={change}
					error={errors.password}
				>
					<label className="check">
						<input
							type="checkbox"
							checked={showPassword}
							onChange={({ target }) => setShowPassword(target.checked)}
						/>
						Show password
					</label>
				</Field>
				{failure && (
					<p className="form__error" role="alert">
						{failure}
					</p>
				)}
				<button className="btn" type="submit" disabled={sending}>
					{sending ? 'Signing in…' : 'Sign in'}
				</button>
			</form>
			<button type="button" className="text-button" onClick={() => onForgot(values.email)}>
				Forgot your password?
			</button>
		</>
	);
}

function ResetForm({ startEmail, onBack }) {
	const { values, errors, change, validate } = useForm({ email: startEmail }, { email });
	const [status, setStatus] = useState('idle');
	const [failure, setFailure] = useState('');

	const handleSubmit = async (event) => {
		event.preventDefault();
		if (status === 'sending') return;
		setFailure('');
		if (!validate(event.currentTarget)) return;
		setStatus('sending');
		try {
			await sendPasswordResetEmail(auth, values.email.trim());
			setStatus('done');
		} catch (error) {
			if (error.code === 'auth/user-not-found') {
				setStatus('done'); // the same answer either way, for the reason given above
				return;
			}
			setFailure(
				error.code === 'auth/too-many-requests'
					? 'Too many attempts. Please wait a few minutes and try again.'
					: explain(error, 'The email could not be sent. Please try again in a moment.')
			);
			setStatus('idle');
		}
	};

	return (
		<>
			<h1>Reset password</h1>
			{status === 'done' ? (
				<p className="lead" role="status">
					If {values.email.trim()} has an account, a link to choose a new password is on its way.
					If you don’t see it in a few minutes, check your spam folder.
				</p>
			) : (
				<>
					<p>Enter the email you sign in with, and we’ll send a link to choose a new password.</p>
					<form className="form" noValidate onSubmit={handleSubmit}>
						<Field
							label="Email address"
							name="email"
							type="email"
							autoComplete="username"
							value={values.email}
							onChange={change}
							error={errors.email}
						/>
						{failure && (
							<p className="form__error" role="alert">
								{failure}
							</p>
						)}
						<button className="btn" type="submit" disabled={status === 'sending'}>
							{status === 'sending' ? 'Sending…' : 'Send the link'}
						</button>
					</form>
				</>
			)}
			<button type="button" className="text-button" onClick={() => onBack(values.email)}>
				Back to sign in
			</button>
		</>
	);
}

export default function SignIn() {
	const [resetting, setResetting] = useState(false);
	const [typedEmail, setTypedEmail] = useState('');
	const navigate = useNavigate();

	// Runs after signing in, and also when someone who is already signed in opens this page.
	useEffect(
		() =>
			onAuthStateChanged(auth, (user) => {
				if (user) navigate('/dashboard', { replace: true });
			}),
		[navigate]
	);

	const show = (reset) => (address) => {
		setTypedEmail(address);
		setResetting(reset);
	};

	return (
		<Layout title={resetting ? 'Reset password' : 'Sign in'} signup={false}>
			<section className="section--top message">
				<div className="wrap">
					<div className="narrow stack">
						{resetting ? (
							<ResetForm startEmail={typedEmail} onBack={show(false)} />
						) : (
							<SignInForm startEmail={typedEmail} onForgot={show(true)} />
						)}
					</div>
				</div>
			</section>
		</Layout>
	);
}
