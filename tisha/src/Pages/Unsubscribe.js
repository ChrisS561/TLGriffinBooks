import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { postToApi } from '../api';
import { LinkButton } from '../Components/Buttons';
import Field from '../Components/Field';
import Layout from '../Components/Layout';
import useForm from '../useForm';
import { email } from '../validation';

export default function Unsubscribe() {
	const [params] = useSearchParams();
	const id = params.get('id');
	const token = params.get('token');

	const { values, errors, change, validate } = useForm({ email: '' }, { email });
	const [useLink, setUseLink] = useState(Boolean(id && token));
	const [status, setStatus] = useState('idle');
	const [failure, setFailure] = useState('');

	const handleSubmit = async (event) => {
		event.preventDefault();
		if (status === 'sending') return;
		setFailure('');
		if (!useLink && !validate(event.currentTarget)) return;

		setStatus('sending');
		try {
			await postToApi('/unsubscribe', useLink ? { id, token } : { email: values.email.trim() });
			setStatus('done');
		} catch (error) {
			setFailure(error.message);
			setStatus('idle');
			// Only a refused link needs the email instead. After a lost connection the link still works.
			if (error.status === 400) setUseLink(false);
		}
	};

	return (
		<Layout title="Unsubscribe" signup={false}>
			<section className="section--top message">
				<div className="wrap">
					<div className="narrow stack">
						{status === 'done' ? (
							<>
								<h1>You’re unsubscribed</h1>
								<p className="lead" role="status">
									You won’t receive any more newsletters. You’re welcome back any time.
								</p>
								<LinkButton to="/">Back to home</LinkButton>
							</>
						) : (
							<>
								<h1>Unsubscribe</h1>
								<p className="lead">
									{useLink
										? 'I’m sorry to see you go. Use the button below to stop receiving my newsletter.'
										: 'I’m sorry to see you go. Enter your email to stop receiving my newsletter.'}
								</p>
								<form className="form" noValidate onSubmit={handleSubmit}>
									{!useLink && (
										<Field
											label="Email address"
											name="email"
											type="email"
											autoComplete="email"
											value={values.email}
											onChange={change}
											error={errors.email}
										/>
									)}
									{failure && (
										<p className="form__error" role="alert">
											{failure}
										</p>
									)}
									<button className="btn" type="submit" disabled={status === 'sending'}>
										{status === 'sending' ? 'Unsubscribing…' : 'Unsubscribe'}
									</button>
								</form>
							</>
						)}
					</div>
				</div>
			</section>
		</Layout>
	);
}
