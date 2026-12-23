import React, { useState } from 'react';
import {
	Alert,
	Container,
	TextField,
	Button,
	TextareaAutosize,
	Typography,
	List,
	ListItem,
} from '@mui/material';
import CircularProgress from '@mui/material/CircularProgress';
import Box from '@mui/material/Box';
import PreviewEmail from './PreviewEmail';
import { auth } from '../../Firebase/Firebase';
import { postToApi } from '../../api';

export default function Newsletter() {
	const [name, setName] = useState('');
	const [subject, setSubject] = useState('');
	const [message, setMessage] = useState('');
	const [image, setImage] = useState('');
	const [loading, setLoading] = useState(false);
	const [result, setResult] = useState(null);

	const handleSubmit = async (e) => {
		e.preventDefault();
		if (!window.confirm('Send this newsletter to every subscriber now?')) return;
		setLoading(true);
		setResult(null);
		try {
			const idToken = await auth.currentUser.getIdToken();
			const { sent, failed } = await postToApi(
				'/newsletter',
				{ name, subject, message, image },
				idToken
			);
			setResult({
				severity: failed ? 'warning' : 'success',
				text: failed
					? `Your newsletter is on its way to ${sent} subscribers, but ${failed} addresses were not accepted. Sending again would email everyone twice.`
					: `Your newsletter is on its way to ${sent} subscribers. You can follow delivery under Broadcasts in Resend.`,
			});
			handleClear();
		} catch (error) {
			setResult({ severity: 'error', text: error.message });
		} finally {
			setLoading(false);
		}
	};

	const handleClear = () => {
		setName('');
		setSubject('');
		setMessage('');
		setImage('');
	};
	return (
		<Container maxWidth="sm" style={{ textAlign: 'center', marginTop: '50px' }}>
			<Typography variant="h2" color="initial">
				Your Subscribers Are Waiting!
			</Typography>
			<Typography variant="subtitle2" color="initial" ml={2}>
				<List sx={{ listStyleType: 'disc' }}>
					<ListItem sx={{ display: 'list-item' }}>
						<strong>Name:</strong> The name or header you want your subscribers
						to see. <br />
						(e.g., "Dear Subscribers","Hello Readers")(Required*)
					</ListItem>
					<ListItem sx={{ display: 'list-item' }}>
						<strong>Subject:</strong>The subject of your newsletter. (Required*)
					</ListItem>
					<ListItem sx={{ display: 'list-item' }}>
						<strong>Image:</strong> Please provide the URL of the image you want
						to display in the newsletter. (Leaving it blank will use the default
						image.)
					</ListItem>
					<ListItem sx={{ display: 'list-item' }}>
						<strong>Message:</strong> The message of your newsletter.
						(Required*)
					</ListItem>
				</List>
				<Typography variant="subtitle2" color="textSecondary" paragraph>
					Fill in the details below to send your newsletter. You can use HTML
					tags to style your message.
				</Typography>
			</Typography>
			<form onSubmit={handleSubmit}>
				<TextField
					label="Name"
					type="text"
					value={name}
					onChange={(e) => setName(e.target.value)}
					fullWidth
					required
					margin="normal"
				/>
				<TextField
					label="Subject"
					type="text"
					value={subject}
					onChange={(e) => setSubject(e.target.value)}
					fullWidth
					margin="normal"
					required
				/>
				<TextField
					label="Image URL"
					type="text"
					value={image}
					onChange={(e) => setImage(e.target.value)}
					fullWidth
					margin="normal"
				/>
				<TextareaAutosize
					minRows={3}
					placeholder="Message"
					value={message}
					onChange={(e) => setMessage(e.target.value)}
					style={{ width: '100%', marginTop: '16px' }}
					required
				/>
				<br />
				{loading ? (
					<Box
						sx={{
							flexDirection: 'column',
							alignItems: 'center',
							justifyContent: 'center',
						}}
					>
						<CircularProgress />
						<Typography sx={{ marginTop: 2, textAlign: 'center' }}>
							Preparing your newsletter. The first one can take a few minutes, so
							keep this page open.
						</Typography>
					</Box>
				) : (
					<>
						<Button
							type="submit"
							variant="contained"
							color="primary"
							disabled={loading}
							style={{ margin: '16px 8px' }}
						>
							Submit
						</Button>
						<Button
							type="button"
							onClick={handleClear}
							variant="contained"
							color="secondary"
						>
							Clear
						</Button>
					</>
				)}
			</form>
			{result && <Alert severity={result.severity}>{result.text}</Alert>}
			<Typography
				variant="h6"
				color="primary"
				style={{ margin: '40px 0 20px' }}
			>
				Preview of Your Newsletter
			</Typography>
			<PreviewEmail
				name={name}
				message={message}
				image={image || '/Newsletter-Welcome-template.jpg'}
			/>
		</Container>
	);
}
