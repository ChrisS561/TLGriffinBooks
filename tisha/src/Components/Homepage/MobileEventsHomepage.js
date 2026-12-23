import React from 'react';
import { Box, Button, Stack, Typography } from '@mui/material';
import { EventBusy as EventBusyIcon } from '@mui/icons-material';
import MobileHomepageEventsDate from './DateMobileHomepage';

const detailText = { color: '#72320A', fontFamily: 'inter', letterSpacing: '1px' };

export default function MobileEventsHomepage({ event }) {
	return (
		<Box sx={{ display: { xs: 'block', sm: 'none' }, padding: '2rem 1rem' }}>
			<Typography
				variant="h3"
				sx={{
					color: '#72320A',
					fontWeight: 'bold',
					fontFamily: 'inter',
					letterSpacing: '2px',
					fontSize: 32,
				}}
				gutterBottom
			>
				{event ? 'Upcoming Events' : 'No Upcoming Events'}
			</Typography>
			<Box
				sx={{
					display: 'flex',
					flexDirection: 'column',
					alignItems: 'center',
					justifyContent: 'center',
					border: '10px double #72320A',
					minHeight: event ? '17rem' : '10rem',
					padding: 2,
				}}
			>
				{event ? (
					<>
						<MobileHomepageEventsDate date={event.date} />
						<Stack direction="column" spacing={2} alignItems="center">
							<Typography variant="body1" sx={{ ...detailText, textAlign: 'center' }}>
								{event.title}
							</Typography>
							<Typography variant="body1" sx={detailText}>
								{event.city}
							</Typography>
							<Button
								variant="contained"
								href="/upcoming-events"
								color="info"
								sx={{ fontFamily: 'inter', fontSize: '15px', letterSpacing: '2px' }}
							>
								VIEW DETAILS
							</Button>
						</Stack>
					</>
				) : (
					<>
						<EventBusyIcon sx={{ fontSize: 40, color: '#72320A', mb: 1 }} />
						<Typography variant="body1" sx={{ ...detailText, textAlign: 'center' }}>
							Check back later for more events!
						</Typography>
					</>
				)}
			</Box>
		</Box>
	);
}
