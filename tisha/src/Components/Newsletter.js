import React from 'react';
import SubscribeForm from './SubscribeForm';

export default function Newsletter() {
	return (
		<section id="newsletter" className="section section--taupe">
			<div className="wrap split split--start">
				<div className="stack">
					<h2>Stay connected</h2>
					<p className="lead">
						Sign up for words of inspiration, and be the first to hear about new books and
						events.
					</p>
				</div>
				<SubscribeForm />
			</div>
		</section>
	);
}
