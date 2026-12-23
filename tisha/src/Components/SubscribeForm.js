import React, { useState } from 'react';
import { postToApi } from '../api';
import { getCaptchaToken, loadCaptcha } from '../captcha';
import useForm from '../useForm';
import { email, required } from '../validation';
import Field from './Field';

const EMPTY = { firstname: '', lastname: '', email: '' };
const RULES = {
	firstname: required('Please enter your first name.', 100),
	lastname: required('Please enter your last name.', 100),
	email,
};

// Starts when someone enters the form, so other visitors never download it.
const prepareCaptcha = () => loadCaptcha().catch(() => {});

export default function SubscribeForm() {
	const { values, errors, change, validate } = useForm(EMPTY, RULES);
	const [status, setStatus] = useState('idle');
	const [failure, setFailure] = useState('');

	const handleSubmit = async (event) => {
		event.preventDefault();
		if (status === 'sending') return;
		setFailure('');
		if (!validate(event.currentTarget)) return;

		setStatus('sending');
		try {
			const { confirm } = await postToApi('/subscribe', {
				firstname: values.firstname.trim(),
				lastname: values.lastname.trim(),
				email: values.email.trim(),
				captchaToken: await getCaptchaToken(),
			});
			setStatus(confirm ? 'confirm' : 'done');
		} catch (error) {
			setFailure(error.message);
			setStatus('idle');
		}
	};

	if (status === 'done') {
		return (
			<p className="lead" role="status">
				Thank you! You're on the list. If you had already signed up, you’ll still get each email only once.
			</p>
		);
	}

	if (status === 'confirm') {
		return (
			<p className="lead" role="status">
				One more step: please open the email we just sent to {values.email.trim()} and confirm it’s you.
				If you don’t see it, check your spam folder.
			</p>
		);
	}

	const field = (name, label, autoComplete, type = 'text') => (
		<Field
			label={label}
			name={name}
			type={type}
			autoComplete={autoComplete}
			value={values[name]}
			onChange={change}
			error={errors[name]}
		/>
	);

	return (
		<form className="form" noValidate onSubmit={handleSubmit} onFocus={prepareCaptcha}>
			<div className="form__names">
				{field('firstname', 'First name', 'given-name')}
				{field('lastname', 'Last name', 'family-name')}
			</div>
			{field('email', 'Email address', 'email', 'email')}
			{failure && (
				<p className="form__error" role="alert">
					{failure}
				</p>
			)}
			<button className="btn" type="submit" disabled={status === 'sending'}>
				{status === 'sending' ? 'Sending…' : 'Subscribe'}
			</button>
			<p className="form__note">
				This site is protected by reCAPTCHA. Google’s{' '}
				<a href="https://policies.google.com/privacy">Privacy Policy</a> and{' '}
				<a href="https://policies.google.com/terms">Terms of Service</a> apply.
			</p>
		</form>
	);
}
