import React from 'react';
import Layout from '../Components/Layout';
import { Photo } from '../Components/Photo';
import { LinkButton } from '../Components/Buttons';
import { formatEventDate, useUpcomingEvent } from '../content/nextEvent';

export default function Events() {
	const event = useUpcomingEvent();
	return (
		<Layout title="Upcoming events">
			<section className="section--top">
				<div className="wrap split">
					<div className="stack">
						<h1>Upcoming events</h1>
						{event ? (
							<>
								<p className="lead">
									<strong>{formatEventDate(event.date, { dateStyle: 'full' })}</strong>
									<br />
									{event.title}, {event.city}
								</p>
								<p className="pre-line">{event.details.trim()}</p>
							</>
						) : (
							<>
								<p className="lead">
									Nothing is on the calendar right now. Join the newsletter and you’ll
									hear about the next event first.
								</p>
								<LinkButton to="#newsletter">Join the newsletter</LinkButton>
							</>
						)}
					</div>
					<Photo name="signing" className="photo-tall" priority />
				</div>
			</section>
		</Layout>
	);
}
