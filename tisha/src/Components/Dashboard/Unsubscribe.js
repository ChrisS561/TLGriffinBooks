import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Avatar from '@mui/material/Avatar';
import Button from '@mui/material/Button';
import CssBaseline from '@mui/material/CssBaseline';
import TextField from '@mui/material/TextField';
import Box from '@mui/material/Box';
import UnsubscribeIcon from '@mui/icons-material/Unsubscribe';
import Typography from '@mui/material/Typography';
import Container from '@mui/material/Container';
import { postToApi } from '../../api';

export default function UnsubscribeForm() {
	const [params] = useSearchParams();
	const id = params.get('id');
	const token = params.get('token');

	const [email, setEmail] = useState('');
	const [useLink, setUseLink] = useState(Boolean(id && token));
	const [status, setStatus] = useState('idle');
	const [error, setError] = useState('');

	const handleSubmit = async (e) => {
		e.preventDefault();
		setStatus('sending');
		setError('');
		try {
			await postToApi('/unsubscribe', useLink ? { id, token } : { email });
			setStatus('done');
		} catch (err) {
			setError(err.message);
			setStatus('idle');
			setUseLink(false);
		}
	};

	return (
		<Container component="main" maxWidth="xs">
			<CssBaseline />
			<Box
				sx={{
					marginTop: 8,
					display: 'flex',
					flexDirection: 'column',
					alignItems: 'center',
				}}
			>
				<Avatar sx={{ m: 1, bgcolor: '#72320A' }}>
					<UnsubscribeIcon />
				</Avatar>
				{status === 'done' ? (
					<Typography component="h1" variant="h5" textAlign="center" role="status">
						You're unsubscribed. You won't receive any more newsletters.
					</Typography>
				) : (
					<>
						<Typography component="h1" variant="h5" textAlign="center">
							{useLink
								? 'Sorry to see you leave. Click below to unsubscribe.'
								: 'Sorry to see you leave. Please enter your email to unsubscribe.'}
						</Typography>
						<Box component="form" onSubmit={handleSubmit} sx={{ mt: 3, width: '100%' }}>
							{!useLink && (
								<TextField
									margin="normal"
									required
									fullWidth
									id="email"
									label="Email Address"
									name="email"
									type="email"
									autoComplete="email"
									value={email}
									onChange={(e) => setEmail(e.target.value)}
								/>
							)}
							<Button
								type="submit"
								fullWidth
								variant="contained"
								disabled={status === 'sending'}
								sx={{ mt: 2 }}
							>
								Unsubscribe
							</Button>
							{error && (
								<Typography variant="body2" color="error" role="alert" sx={{ mt: 2 }}>
									{error}
								</Typography>
							)}
						</Box>
					</>
				)}
			</Box>
		</Container>
	);
}
