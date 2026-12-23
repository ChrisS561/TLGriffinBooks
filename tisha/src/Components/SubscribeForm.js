import React, { useState } from 'react';
import { postToApi } from '../api';
import useForm from '../useForm';
import { email, required } from '../validation';
import Field from './Field';

const EMPTY = { firstname: '', lastname: '', email: '' };
const RULES = {
	firstname: required('Please enter your first name.', 100),
	lastname: required('Please enter your last name.', 100),
	email,
};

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
			await postToApi('/subscribe', {
				firstname: values.firstname.trim(),
				lastname: values.lastname.trim(),
				email: values.email.trim(),
			});
			setStatus('done');
		} catch (error) {
			setFailure(error.message);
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
		<form className="form" noValidate onSubmit={handleSubmit}>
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
		</form>
	);
}
