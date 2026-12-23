import React from 'react';
import { Box, Button, Typography } from '@mui/material';
import NavBar from '../Components/Navigation/NavBar';
import Footer from '../Components/Footer/Footer';

export default function NotFound() {
	return (
		<Box sx={{ overflowX: 'hidden' }}>
			<NavBar />
			<Box
				sx={{
					minHeight: '70vh',
					display: 'flex',
					flexDirection: 'column',
					alignItems: 'center',
					justifyContent: 'center',
					textAlign: 'center',
					padding: 3,
					color: '#72320A',
				}}
			>
				<Typography variant="h4" component="h1" sx={{ fontFamily: 'inter', fontWeight: 'bold' }} gutterBottom>
					Page not found
				</Typography>
				<Typography sx={{ fontFamily: 'inter', mb: 3 }}>
					Sorry, that page doesn't exist or has moved.
				</Typography>
				<Button variant="contained" color="info" href="/" sx={{ fontFamily: 'inter' }}>
					Back to home
				</Button>
			</Box>
			<Footer />
		</Box>
	);
}
