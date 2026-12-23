import React, { useEffect, useMemo, useState } from 'react';
import { DataGrid } from '@mui/x-data-grid';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { collection, deleteDoc, doc, getDocs } from 'firebase/firestore';
import { db } from '../../Firebase/Firebase';

const sameAddress = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();

const COLUMNS = [
	{ field: 'firstName', headerName: 'First name', width: 180 },
	{ field: 'lastName', headerName: 'Last name', width: 180 },
	{ field: 'email', headerName: 'Email', flex: 1, minWidth: 240 },
];

export default function Subscribers() {
	const [rows, setRows] = useState([]);
	const [status, setStatus] = useState('loading');
	const [result, setResult] = useState(null);

	useEffect(() => {
		getDocs(collection(db, 'users'))
			.then(({ docs }) => {
				setRows(
					docs.map((entry) => {
						const { firstname, lastname, email } = entry.data();
						return { id: entry.id, firstName: firstname, lastName: lastname, email };
					})
				);
				setStatus('ready');
			})
			.catch((error) => {
				console.error(error);
				setStatus('failed');
			});
	}, []);

	const columns = useMemo(() => {
		// The next newsletter also takes them off Resend's list, before anything is sent.
		const remove = async ({ id, email }) => {
			const entries = rows.filter((row) => sameAddress(row.email, email)).length;
			const question =
				entries > 1
					? `${email} is on the list ${entries} times. Remove this one entry? They stay subscribed as long as one is left. This cannot be undone.`
					: `Remove ${email} from the newsletter? This cannot be undone.`;
			if (!window.confirm(question)) return;
			setResult(null);
			try {
				await deleteDoc(doc(db, 'users', id));
				setRows((current) => current.filter((row) => row.id !== id));
				setResult({ severity: 'success', text: `${email} is removed.` });
			} catch (error) {
				console.error(error);
				setResult({ severity: 'error', text: `${email} was not removed. Please try again.` });
			}
		};
		return [
			...COLUMNS,
			{
				field: 'remove',
				headerName: 'Remove',
				width: 120,
				sortable: false,
				filterable: false,
				renderCell: ({ row }) => (
					<Button size="small" color="error" aria-label={`Remove ${row.email}`} onClick={() => remove(row)}>
						Remove
					</Button>
				),
			},
		];
	}, [rows]);

	if (status === 'failed') {
		return <Alert severity="error">The subscribers could not be loaded. Please try again later.</Alert>;
	}
	return (
		<>
			{status === 'ready' && <Typography sx={{ mb: 2 }}>{rows.length} subscribers</Typography>}
			{result && (
				<Alert severity={result.severity} sx={{ mb: 2 }}>
					{result.text}
				</Alert>
			)}
			<Box sx={{ height: 640, backgroundColor: 'white' }}>
				<DataGrid
					rows={rows}
					columns={columns}
					loading={status === 'loading'}
					initialState={{ pagination: { paginationModel: { pageSize: 25 } } }}
					pageSizeOptions={[25, 50, 100]}
					disableRowSelectionOnClick
				/>
			</Box>
		</>
	);
}
