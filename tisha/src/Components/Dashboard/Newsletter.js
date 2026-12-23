import React, { useEffect, useState } from 'react';
import { Alert, Box, Button, Stack, TextField, Typography } from '@mui/material';
import { auth } from '../../Firebase/Firebase';
import { postToApi } from '../../api';
import useForm from '../../useForm';
import { optionalHttpsUrl, required } from '../../validation';
import PreviewEmail from './PreviewEmail';

const EMPTY = { name: '', subject: '', image: '', message: '' };
const RULES = {
	name: required('Please enter a greeting, such as Dear Readers.', 100),
	subject: required('Please enter a subject.', 200),
	image: optionalHttpsUrl,
	message: required('Please write a message.', 50000),
};

// The draft stays in this browser, so it is still here after a visit to the Images screen,
// a closed tab or an expired sign-in.
const DRAFT_KEY = 'newsletterDraft';

function loadDraft() {
	try {
		return { ...EMPTY, ...JSON.parse(localStorage.getItem(DRAFT_KEY)) };
	} catch {
		return EMPTY;
	}
}

function saveDraft(draft) {
	try {
		localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
	} catch {
		// Some browsers block storage. Everything else still works.
	}
}

export default function Newsletter() {
	const { values, errors, change, reset, validate } = useForm(loadDraft, RULES);
	const [busy, setBusy] = useState(''); // '', 'test' or 'send'
	const [result, setResult] = useState(null);

	useEffect(() => saveDraft(values), [values]);

	const post = async (path) => {
		if (!auth.currentUser) throw new Error('Your sign-in has expired. Please sign out and sign in again.');
		return postToApi(path, values, await auth.currentUser.getIdToken());
	};

	const run = async (kind, action) => {
		setBusy(kind);
		setResult(null);
		try {
			setResult(await action());
		} catch (error) {
			setResult({ severity: 'error', text: error.message });
		} finally {
			setBusy('');
		}
	};

	const sendTest = ({ currentTarget }) => {
		setResult(null);
		if (!validate(currentTarget.form)) return;
		run('test', async () => {
			const { to } = await post('/newsletter/test');
			return { severity: 'success', text: `A test is on its way to ${to}. Nobody else gets it.` };
		});
	};

	const sendToEveryone = (event) => {
		event.preventDefault();
		setResult(null);
		if (busy || !validate(event.currentTarget)) return;
		if (!window.confirm('Send this newsletter to every subscriber now? This cannot be undone.')) return;
		run('send', async () => {
			const { sent, failed } = await post('/newsletter');
			reset(EMPTY);
			return failed
				? {
						severity: 'warning',
						text: `Your newsletter is on its way to ${sent} subscribers, but ${failed} addresses were not accepted. Sending again would email everyone twice.`,
					}
				: {
						severity: 'success',
						text: `Your newsletter is on its way to ${sent} subscribers. You can follow delivery under Broadcasts in Resend.`,
					};
		});
	};

	const clear = () => {
		if (!window.confirm('Clear everything you have written?')) return;
		reset(EMPTY);
		setResult(null);
	};

	const field = (name, label, helperText, more) => (
		<TextField
			label={label}
			name={name}
			value={values[name]}
			onChange={change}
			error={Boolean(errors[name])}
			helperText={errors[name] || helperText}
			disabled={Boolean(busy)}
			{...more}
		/>
	);

	return (
		<Box sx={{ display: 'grid', gap: 4, gridTemplateColumns: { md: '1fr 1fr' }, alignItems: 'start' }}>
			<Box component="form" noValidate onSubmit={sendToEveryone} sx={{ minWidth: 0 }}>
				<Typography variant="h5" component="h2" gutterBottom>
					Write a newsletter
				</Typography>
				<Typography sx={{ mb: 3 }}>
					Your draft is saved in this browser until you send or clear it.
				</Typography>
				<Stack spacing={2}>
					{field('name', 'Greeting', 'For example: Dear Readers. A comma is added for you.')}
					{field('subject', 'Subject', 'The line people see in their inbox.')}
					{field(
						'image',
						'Image link (optional)',
						'Copy a link from the Images screen. Leave it empty to use the standard picture.',
						{ type: 'url' }
					)}
					{field('message', 'Message', 'Line breaks are kept. You can also use HTML tags.', {
						multiline: true,
						minRows: 8,
					})}
					{busy === 'send' && (
						<Alert severity="info">
							Preparing your newsletter. The first one can take a few minutes, so keep this page open.
						</Alert>
					)}
					{result && <Alert severity={result.severity}>{result.text}</Alert>}
					<Stack direction="row" flexWrap="wrap" useFlexGap spacing={2}>
						<Button type="button" variant="outlined" onClick={sendTest} disabled={Boolean(busy)}>
							{busy === 'test' ? 'Sending…' : 'Send me a test'}
						</Button>
						<Button type="submit" variant="contained" disabled={Boolean(busy)}>
							{busy === 'send' ? 'Sending…' : 'Send to everyone'}
						</Button>
						<Button type="button" color="error" onClick={clear} disabled={Boolean(busy)}>
							Clear
						</Button>
					</Stack>
				</Stack>
			</Box>
			<Box sx={{ minWidth: 0 }}>
				<Typography variant="h5" component="h2" gutterBottom>
					Preview
				</Typography>
				<PreviewEmail name={values.name} message={values.message} image={values.image} />
			</Box>
		</Box>
	);
}
