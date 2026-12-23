import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { postToApi } from '../api';
import { LinkButton } from '../Components/Buttons';
import Layout from '../Components/Layout';

/**
 * Where the confirmation email leads. It waits for a click, because some mail apps open
 * every link in an email by themselves.
 */
export default function Confirm() {
	const [params] = useSearchParams();
	const [status, setStatus] = useState('idle');
	const [failure, setFailure] = useState('');

	const confirm = async () => {
		setStatus('sending');
		setFailure('');
		try {
			await postToApi('/confirm', { data: params.get('data'), token: params.get('token') });
			setStatus('done');
		} catch (error) {
			setFailure(error.message);
			setStatus('idle');
		}
	};

	return (
		<Layout title="Confirm your email" signup={false}>
			<section className="section--top message">
				<div className="wrap">
					<div className="narrow stack">
						{status === 'done' ? (
							<>
								<h1>Thank you!</h1>
								<p className="lead" role="status">
									You’re on the list.
								</p>
								<LinkButton to="/">Back to home</LinkButton>
							</>
						) : (
							<>
								<h1>One last step</h1>
								<p className="lead">Use the button below to join my newsletter.</p>
								{failure && (
									<p className="form__error" role="alert">
										{failure}
									</p>
								)}
								<button type="button" className="btn" onClick={confirm} disabled={status === 'sending'}>
									{status === 'sending' ? 'Confirming…' : 'Confirm my email'}
								</button>
							</>
						)}
					</div>
				</div>
			</section>
		</Layout>
	);
}
