import React from 'react';
import Layout, { CONTACT_EMAIL } from '../Components/Layout';
import { LinkButton } from '../Components/Buttons';

function Message({ title, children, to, action }) {
	return (
		<Layout title={title}>
			<section className="section--top message">
				<div className="wrap stack">
					<h1>{title}</h1>
					<p className="lead">{children}</p>
					<LinkButton to={to}>{action}</LinkButton>
				</div>
			</section>
		</Layout>
	);
}

const contact = <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;

export const PaymentSuccess = () => (
	<Message title="Thank you!" to="/" action="Back to home">
		Your payment went through. Thank you for buying my book. If you have a question about your
		order, email me at {contact}.
	</Message>
);

export const PaymentFailed = () => (
	<Message title="Payment didn’t go through" to="/a-womans-worth" action="Back to the book">
		I’m sorry, something went wrong with your payment. Please try again, or email me at {contact}{' '}
		if it keeps happening.
	</Message>
);

export const NotFound = () => (
	<Message title="Page not found" to="/" action="Back to home">
		Sorry, that page doesn’t exist or has moved.
	</Message>
);
