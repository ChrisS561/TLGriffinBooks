import React from 'react';
import Layout from '../Components/Layout';
import { BookCover, Photo } from '../Components/Photo';
import { BuyButton, LinkButton } from '../Components/Buttons';
import { formatEventDate, useUpcomingEvent } from '../content/nextEvent';
import swirlTall from '../images/gold-swirl-tall.webp';
import swirlWide from '../images/gold-swirl-wide.webp';

// The tall version is turned on its side so the gold sits behind the book on phones.
const swirl = {
	'--swirl-tall': `url(${swirlTall})`,
	'--swirl-wide': `url(${swirlWide})`,
};

export default function Home() {
	const event = useUpcomingEvent();
	return (
		<Layout>
			<section className="hero" style={swirl}>
				<div className="wrap split hero__grid">
					<div className="stack hero__text">
						<h1>A Woman’s Worth</h1>
						<p className="lead">
							T.L. Griffin’s autobiography of faith, encouragement, and the people God
							places in our path.
						</p>
						<div className="actions">
							<BuyButton />
							<LinkButton to="/preview" outline>
								Read a preview
							</LinkButton>
						</div>
					</div>
					<BookCover />
				</div>
			</section>

			<section className="quote-band">
				<div className="wrap">
					<figure>
						<blockquote>
							“A mother is a beacon of light that shines bright to light up this world.”
						</blockquote>
						<figcaption>From A Woman’s Worth</figcaption>
					</figure>
				</div>
			</section>

			<section className="author">
				<Photo name="bridge" className="author__photo" />
				<div className="stack author__text">
					<h2>About the author</h2>
					<p className="lead">
						T.L. Griffin has been a nurse for more than two decades. The remarkable women
						in her life lifted her up, and she writes to do the same for others.
					</p>
					<LinkButton to="/about" outline>
						Read her story
					</LinkButton>
				</div>
			</section>

			<section className="section">
				<div className="wrap split">
					<div className="stack">
						<h2>{event ? 'Next event' : 'Events'}</h2>
						{event ? (
							<>
								<p className="lead">
									<strong>{formatEventDate(event.date, { dateStyle: 'full' })}</strong>
									<br />
									{event.title}, {event.city}
								</p>
								<LinkButton to="/upcoming-events">See the details</LinkButton>
							</>
						) : (
							<>
								<p className="lead">
									Nothing is on the calendar right now. Join the newsletter and you’ll
									hear about the next event first.
								</p>
								<LinkButton to="#newsletter" outline>
									Join the newsletter
								</LinkButton>
							</>
						)}
					</div>
					<Photo name="signing" className="photo-wide" />
				</div>
			</section>
		</Layout>
	);
}
