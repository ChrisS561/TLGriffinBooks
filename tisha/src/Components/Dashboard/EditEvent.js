import React, { useEffect, useState } from 'react';
import { Alert, Box, Button, CircularProgress, Stack, TextField, Typography } from '@mui/material';
import { deleteDoc, doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../../Firebase/Firebase';
import useForm from '../../useForm';
import { required } from '../../validation';
import { EVENT_FIELDS, EVENT_PATH, formatEventDate, getUpcomingEvent } from '../../content/nextEvent';

const EMPTY = Object.fromEntries(EVENT_FIELDS.map((name) => [name, '']));
const RULES = {
	date: (value) => {
		if (!value) return 'Please choose a date.';
		return getUpcomingEvent({ date: value }) ? '' : 'That date has already passed.';
	},
	title: required('Please enter the event name.', 150),
	city: required('Please enter the city.', 100),
	details: required('Please add the address and the time.', 2000),
};
const eventDoc = () => doc(db, ...EVENT_PATH);

/** One line saying what visitors see right now. */
function describe(saved) {
	if (!saved) return 'The website says there are no upcoming events.';
	const when = formatEventDate(saved.date, { dateStyle: 'full' });
	return getUpcomingEvent(saved)
		? `The website is showing "${saved.title}" on ${when}.`
		: `"${saved.title}" was on ${when}, so the website no longer shows it.`;
}

export default function EditEvent() {
	const { values, errors, change, reset, validate } = useForm(EMPTY, RULES);
	const [saved, setSaved] = useState(null);
	const [status, setStatus] = useState('loading');
	const [result, setResult] = useState(null);

	useEffect(() => {
		getDoc(eventDoc())
			.then((snapshot) => {
				if (snapshot.exists()) {
					const event = { ...EMPTY, ...snapshot.data() };
					setSaved(event);
					reset(event);
				}
				setStatus('ready');
			})
			.catch((error) => {
				console.error(error);
				setStatus('failed');
			});
		// Loads once, when the screen opens.
	}, []);

	const run = async (action, success) => {
		setStatus('saving');
		setResult(null);
		try {
			await action();
			setResult({ severity: 'success', text: success });
		} catch (error) {
			console.error(error);
			setResult({ severity: 'error', text: 'That did not save. Please try again.' });
		}
		setStatus('ready');
	};

	const save = (submitEvent) => {
		submitEvent.preventDefault();
		setResult(null);
		if (status === 'saving' || !validate(submitEvent.currentTarget)) return;
		const event = Object.fromEntries(EVENT_FIELDS.map((name) => [name, values[name].trim()]));
		run(async () => {
			await setDoc(eventDoc(), event);
			setSaved(event);
			reset(event);
		}, 'Saved. The event is on the website now.');
	};

	const remove = () => {
		if (!window.confirm('Remove this event from the website?')) return;
		run(async () => {
			await deleteDoc(eventDoc());
			setSaved(null);
			reset(EMPTY);
		}, 'Removed from the website.');
	};

	if (status === 'loading') return <CircularProgress aria-label="Loading the event" />;
	if (status === 'failed') {
		return <Alert severity="error">The event could not be loaded. Please try again later.</Alert>;
	}

	const saving = status === 'saving';
	const field = (name, label, helperText, more) => (
		<TextField
			label={label}
			name={name}
			value={values[name]}
			onChange={change}
			error={Boolean(errors[name])}
			helperText={errors[name] || helperText}
			{...more}
		/>
	);
	return (
		<Box component="form" noValidate onSubmit={save} sx={{ maxWidth: 600 }}>
			<Typography variant="h5" component="h2" gutterBottom>
				Upcoming event
			</Typography>
			<Typography sx={{ mb: 2 }}>{describe(saved)}</Typography>
			<Stack spacing={2}>
				{field('date', 'Date', '', { type: 'date', InputLabelProps: { shrink: true } })}
				{field('title', 'Event name')}
				{field('city', 'City', '', { placeholder: 'Austin, TX' })}
				{field('details', 'Details', 'Include the address and the time. Line breaks are kept.', {
					multiline: true,
					minRows: 5,
				})}
				{result && <Alert severity={result.severity}>{result.text}</Alert>}
				<Stack direction="row" spacing={2}>
					<Button type="submit" variant="contained" disabled={saving}>
						Save event
					</Button>
					{saved && (
						<Button color="error" onClick={remove} disabled={saving}>
							Remove event
						</Button>
					)}
				</Stack>
			</Stack>
		</Box>
	);
}
