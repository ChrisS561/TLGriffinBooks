import React, { useEffect, useState } from 'react';
import { Alert, Box, Button, CircularProgress, Stack, TextField, Typography } from '@mui/material';
import { deleteDoc, doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../../Firebase/Firebase';
import { EVENT_FIELDS, EVENT_PATH, formatEventDate, getUpcomingEvent } from '../../content/nextEvent';

const EMPTY = Object.fromEntries(EVENT_FIELDS.map((name) => [name, '']));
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
	const [form, setForm] = useState(EMPTY);
	const [saved, setSaved] = useState(null);
	const [status, setStatus] = useState('loading');
	const [result, setResult] = useState(null);

	useEffect(() => {
		getDoc(eventDoc())
			.then((snapshot) => {
				if (snapshot.exists()) {
					const event = { ...EMPTY, ...snapshot.data() };
					setSaved(event);
					setForm(event);
				}
				setStatus('ready');
			})
			.catch((error) => {
				console.error(error);
				setStatus('failed');
			});
	}, []);

	const change = ({ target }) => setForm((current) => ({ ...current, [target.name]: target.value }));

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
		const event = Object.fromEntries(EVENT_FIELDS.map((name) => [name, form[name].trim()]));
		if (EVENT_FIELDS.some((name) => !event[name])) {
			setResult({ severity: 'error', text: 'Please fill in every box.' });
			return;
		}
		if (!getUpcomingEvent(event)) {
			setResult({ severity: 'error', text: 'That date has already passed.' });
			return;
		}
		run(async () => {
			await setDoc(eventDoc(), event);
			setSaved(event);
			setForm(event);
		}, 'Saved. The event is on the website now.');
	};

	const remove = () => {
		if (!window.confirm('Remove this event from the website?')) return;
		run(async () => {
			await deleteDoc(eventDoc());
			setSaved(null);
			setForm(EMPTY);
		}, 'Removed from the website.');
	};

	if (status === 'loading') return <CircularProgress aria-label="Loading the event" />;
	if (status === 'failed') {
		return <Alert severity="error">The event could not be loaded. Please try again later.</Alert>;
	}

	const saving = status === 'saving';
	return (
		<Box component="form" noValidate onSubmit={save} sx={{ maxWidth: 600 }}>
			<Typography variant="h5" component="h2" gutterBottom>
				Upcoming event
			</Typography>
			<Typography sx={{ mb: 2 }}>{describe(saved)}</Typography>
			<Stack spacing={2}>
				<TextField
					label="Date"
					name="date"
					type="date"
					value={form.date}
					onChange={change}
					InputLabelProps={{ shrink: true }}
				/>
				<TextField label="Event name" name="title" value={form.title} onChange={change} />
				<TextField label="City" name="city" value={form.city} onChange={change} placeholder="Austin, TX" />
				<TextField
					label="Details"
					name="details"
					value={form.details}
					onChange={change}
					multiline
					minRows={5}
					helperText="Include the address and the time. Line breaks are kept."
				/>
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
