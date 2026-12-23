import React from 'react';
import { Typography } from '@mui/material';
import '../index.css';
import { formatEventDate } from '../content/nextEvent';

export default function UpcomingEventsText({ event }) {
	return (
		<Typography
			variant="body1"
			component="div"
			sx={{
				textAlign: 'left',
				padding: { xs: 4, sm: 5, md: 7, lg: 10 },
				fontFamily: 'inter',
				fontSize: { xs: 16, md: 18, lg: 20 },
				color: '#72320A',
				backgroundColor: 'white',
				whiteSpace: 'pre-line',
			}}
		>
			{event ? (
				<>
					<strong>Mark your calendar: {formatEventDate(event.date, { dateStyle: 'full' })}</strong>
					{'\n\n'}
					{event.details.trim()}
				</>
			) : (
				<>
					<strong>There are no upcoming events right now.</strong>
					{'\n\n'}
					Subscribe to the newsletter to hear about the next one, or check back later.
				</>
			)}
		</Typography>
	);
}
