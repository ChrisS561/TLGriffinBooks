import React from 'react';
import '../../index.css';
import { Box, Button, Stack, Typography } from '@mui/material';
import { EventBusy as EventBusyIcon } from '@mui/icons-material';
import HomepageEventsDate from './DateHomepage';
import MobileHomepageEvents from './MobileEventsHomepage';
import { useUpcomingEvent } from '../../content/nextEvent';

const detailText = {
	color: '#72320A',
	fontFamily: 'inter',
	letterSpacing: '1px',
	fontSize: { sm: 25, md: 30 },
};

export default function EventsHomepage() {
	const event = useUpcomingEvent();
	return (
		<div className="events">
			<Box sx={{ display: { xs: 'none', sm: 'block' }, paddingTop: 30 }}>
				<Box
					sx={{
						display: 'flex',
						flexDirection: 'column',
						alignItems: 'center',
						justifyContent: 'center',
						border: '10px double #72320A',
						width: '70%',
						height: { sm: '20rem', md: '25rem' },
						margin: '0 auto',
					}}
				>
					<Stack
						direction="column"
						spacing={{ md: 1, lg: 3 }}
						sx={{ paddingLeft: { md: event ? 10 : 0, lg: 0 } }}
					>
						<Typography
							variant="h3"
							sx={{
								color: '#72320A',
								fontWeight: 'bold',
								fontFamily: 'inter',
								letterSpacing: '3px',
								fontSize: { sm: 32, md: 44, lg: 56 },
							}}
							gutterBottom
						>
							{event ? (
								'Upcoming Events'
							) : (
								<>
									No Upcoming Events{' '}
									<EventBusyIcon sx={{ fontSize: '2rem', verticalAlign: 'middle' }} />
								</>
							)}
						</Typography>
						{event ? (
							<>
								<Typography variant="body1" sx={detailText} gutterBottom>
									{event.title}
								</Typography>
								<Typography variant="body1" sx={detailText} gutterBottom>
									{event.city}
								</Typography>
								<Button
									variant="contained"
									href="/upcoming-events"
									color="info"
									sx={{
										transition: 'box-shadow 0.3s ease',
										':hover': {
											boxShadow: '0px 0px 10px rgba(0, 0, 0, 0.3)',
											animation: 'shake 0.5s',
										},
										maxWidth: '11rem',
										fontFamily: 'inter',
										fontSize: '15px',
										letterSpacing: '2px',
									}}
								>
									VIEW DETAILS
								</Button>
							</>
						) : (
							<Typography variant="body1" sx={{ ...detailText, textAlign: 'center' }}>
								Check back later for more events!
							</Typography>
						)}
					</Stack>
				</Box>
				{event && <HomepageEventsDate date={event.date} />}
			</Box>
			<MobileHomepageEvents event={event} />
		</div>
	);
}
