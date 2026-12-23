import React, { useState } from 'react';
import { postToApi } from '../api';

const NAME_FIELDS = [
	{ name: 'firstname', label: 'First name', type: 'text', autoComplete: 'given-name' },
	{ name: 'lastname', label: 'Last name', type: 'text', autoComplete: 'family-name' },
];
const EMAIL_FIELD = { name: 'email', label: 'Email address', type: 'email', autoComplete: 'email' };
const FIELDS = [...NAME_FIELDS, EMAIL_FIELD];

// Catches typing mistakes. The server does the full check.
const LOOKS_LIKE_EMAIL = /^\S+@\S+\.\S+$/;

export default function SubscribeForm() {
	const [form, setForm] = useState({ firstname: '', lastname: '', email: '' });
	const [showMissing, setShowMissing] = useState(false);
	const [status, setStatus] = useState('idle');
	const [error, setError] = useState('');

	const handleInput = ({ target }) =>
		setForm((current) => ({ ...current, [target.name]: target.value }));

	const handleSubmit = async (event) => {
		event.preventDefault();
		setError('');

		if (FIELDS.some(({ name }) => !form[name].trim())) {
			setShowMissing(true);
			setError('Please fill in all three boxes.');
			return;
		}
		if (!LOOKS_LIKE_EMAIL.test(form.email.trim())) {
			setError('Please enter a valid email address.');
			return;
		}

		setStatus('sending');
		try {
			await postToApi('/subscribe', form);
			setStatus('done');
		} catch (err) {
			setError(err.message);
			setStatus('idle');
		}
	};

	if (status === 'done') {
		return (
			<p className="lead" role="status">
				Thank you! You're on the list.
			</p>
		);
	}

	const field = ({ name, label, type, autoComplete }) => (
		<div className="field" key={name}>
			<label htmlFor={name}>{label}</label>
			<input
				id={name}
				name={name}
				type={type}
				autoComplete={autoComplete}
				required
				value={form[name]}
				onChange={handleInput}
				aria-invalid={showMissing && !form[name].trim()}
			/>
		</div>
	);

	return (
		<form className="form" noValidate onSubmit={handleSubmit}>
			<div className="form__names">{NAME_FIELDS.map(field)}</div>
			{field(EMAIL_FIELD)}
			{error && (
				<p className="form__error" role="alert">
					{error}
				</p>
			)}
			<button className="btn" type="submit" disabled={status === 'sending'}>
				{status === 'sending' ? 'Sending…' : 'Subscribe'}
			</button>
		</form>
	);
}
