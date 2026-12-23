import React from 'react';
import { Link } from 'react-router-dom';

export function BuyButton() {
	return (
		<a className="btn" href={process.env.REACT_APP_STRIPE_URL}>
			Buy now
		</a>
	);
}

export function LinkButton({ to, outline, children }) {
	return (
		<Link className={outline ? 'btn btn--outline' : 'btn'} to={to}>
			{children}
		</Link>
	);
}
