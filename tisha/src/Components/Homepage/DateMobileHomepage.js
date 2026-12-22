import { Box, Stack, Typography } from '@mui/material';
import React from 'react';
import { formatEventDate } from '../../content/nextEvent';

export default function DateMobileHomepage({ date }) {
	return (
		<div>
			<Box
				sx={{
					display: { xs: 'flex', sm: 'none' },
					height: 100,
				}}
			>
				<Stack
					direction="row"
					spacing={2}
					sx={{ alignItems: 'center', paddingTop: 3 }}
				>
					<Typography
						variant="h3"
						sx={{
							color: '#72320A',
							textTransform: 'capitalize',
							fontWeight: 'bold',
							fontFamily: 'inter',
							letterSpacing: '3px',
							fontSize: 35,
						}}
					>
						{formatEventDate(date, { month: 'short' })}
					</Typography>
					<Typography
						variant="h3"
						sx={{
							color: '#72320A',
							textTransform: 'capitalize',
							fontWeight: 'bold',
							fontFamily: 'inter',
							letterSpacing: '3px',
							fontSize: 35,
						}}
					>
						{formatEventDate(date, { day: 'numeric' })}
					</Typography>
				</Stack>
			</Box>
		</div>
	);
}
