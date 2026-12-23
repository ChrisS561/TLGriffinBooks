import { Button, Stack, TextField, Typography } from '@mui/material';
import React, { useState } from 'react';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import validator from 'validator';
import { postToApi } from '../../api';

const FIELDS = [
	{ name: 'firstname', label: 'First Name', type: 'text', autoComplete: 'given-name' },
	{ name: 'lastname', label: 'Last Name', type: 'text', autoComplete: 'family-name' },
	{ name: 'email', label: 'Enter your email address', type: 'email', autoComplete: 'email' },
];

export default function SubmitButtonFormControl() {
	const [inputForm, setInputForm] = useState({ firstname: '', lastname: '', email: '' });
	const [showMissing, setShowMissing] = useState(false);
	const [status, setStatus] = useState('idle');
	const [error, setError] = useState('');

	const handleInput = ({ target }) =>
		setInputForm((form) => ({ ...form, [target.name]: target.value }));

	const handleSubmit = async (event) => {
		event.preventDefault();
		setError('');

		if (FIELDS.some(({ name }) => !inputForm[name].trim())) {
			setShowMissing(true);
			return;
		}
		if (!validator.isEmail(inputForm.email.trim())) {
			setError('Please enter a valid email address.');
			return;
		}

		setStatus('sending');
		try {
			await postToApi('/subscribe', inputForm);
			setStatus('done');
		} catch (err) {
			setError(err.message);
			setStatus('idle');
		}
	};

	if (status === 'done') {
		return (
			<Stack direction="row" spacing={1} alignItems="center" role="status" sx={{ py: 3, pr: 3 }}>
				<CheckCircleOutlineIcon sx={{ color: 'green' }} />
				<Typography sx={{ fontFamily: 'inter', color: '#72320A' }}>
					Thank you! You're on the list.
				</Typography>
			</Stack>
		);
	}

	return (
		<Stack component="form" noValidate direction="column" onSubmit={handleSubmit}>
			{FIELDS.map(({ name, ...field }) => {
				const missing = showMissing && !inputForm[name].trim();
				return (
					<TextField
						key={name}
						{...field}
						required
						id={name}
						name={name}
						variant="standard"
						value={inputForm[name]}
						onChange={handleInput}
						sx={{ width: '100%', maxWidth: '15rem' }}
						error={missing}
						helperText={missing ? 'All fields are required' : ''}
					/>
				);
			})}
			{error && (
				<Typography variant="body2" color="error" role="alert" sx={{ mt: 1, maxWidth: '15rem' }}>
					{error}
				</Typography>
			)}
			<Button
				type="submit"
				variant="contained"
				color="info"
				disabled={status === 'sending'}
				sx={{
					transition: 'box-shadow 0.3s ease',
					':hover': { boxShadow: '0px 0px 10px rgba(0, 0, 0, 0.3)' },
					width: '100%',
					maxWidth: '10rem',
					fontFamily: 'inter',
					fontSize: '12px',
					letterSpacing: '3px',
					marginTop: 1,
				}}
			>
				{status === 'sending' ? 'SENDING…' : 'SUBSCRIBE'}
			</Button>
		</Stack>
	);
}
