import React from 'react';
import { Grid, Typography } from '@mui/material';
import '../index.css';
import Navbar from '../Components/Navigation/NavBar';
import BookSigningPicture from '../Components/ImageDisplay/BookSigningPicture';
import UpcomingEventsText from './UpcomingEventsText';
import Footer from '../Components/Footer/Footer';
import { getUpcomingEvent } from '../content/nextEvent';

export default function UpcomingEvents() {
	const event = getUpcomingEvent();
	return (
		<Grid
			container
			className="upcoming-events"
			alignItems="center"
			justifyContent={{ md: 'center' }}
		>
			<Navbar />

			<Grid item xs={12} sm={6} md={5} lg={3} margin={{ xs: 2, sm: 0 }}>
				<BookSigningPicture />
			</Grid>
			<Grid
				item
				display="flex"
				flexDirection="column"
				justifyContent="center"
				textAlign={{ xs: 'left', md: 'left' }}
			>
				<Typography
					variant="h3"
					sx={{
						color: '#72320A',
						textTransform: 'capitalize',
						letterSpacing: { xs: '2px', sm: '1px' },
						fontFamily: 'Inter, sans-serif',
						fontSize: { xs: 21, sm: 25, lg: 25 },
						paddingLeft: { xs: 2, sm: 4, md: 4 },
						mt: { sm: 15 },
					}}
					gutterBottom
				>
					{event ? event.title : "A Woman's Worth"}
				</Typography>
				<Typography
					variant="h3"
					sx={{
						color: '#72320A',
						textTransform: 'capitalize',
						fontWeight: 'bold',
						letterSpacing: { xs: '5px', sm: '10px' },
						fontFamily: 'Inter, sans-serif',
						fontSize: { xs: 36, sm: 48, lg: 60 },
						paddingLeft: { xs: 2, sm: 4, md: 4 },
					}}
				>
					UPCOMING
				</Typography>
				<Typography
					variant="h3"
					sx={{
						color: '#72320A',
						textTransform: 'capitalize',
						fontWeight: 'bold',
						letterSpacing: { xs: '5px', sm: '10px' },
						fontFamily: 'Inter, sans-serif',
						fontSize: { xs: 36, sm: 48, lg: 60 },
						paddingLeft: { xs: 2, sm: 4, md: 4 },
					}}
					gutterBottom
				>
					EVENTS
				</Typography>
			</Grid>
			<Grid item xs={12} mt={{ xs: 10, sm: 15 }}>
				<UpcomingEventsText event={event} />
			</Grid>
			<Grid item xs={12}>
				<Footer />
			</Grid>
		</Grid>
	);
}
