import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { DataGrid } from '@mui/x-data-grid';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { deleteObject, getDownloadURL, listAll, ref } from 'firebase/storage';
import { storage } from '../../Firebase/Firebase';
import UploadButton from './UploadButton';

function CopyButton({ url }) {
	const [label, setLabel] = useState('Copy link');
	const copy = () =>
		navigator.clipboard.writeText(url).then(
			() => setLabel('Copied'),
			() => setLabel('Could not copy')
		);
	return (
		<Button size="small" onClick={copy}>
			{label}
		</Button>
	);
}

const COLUMNS = [
	{ field: 'name', headerName: 'Name', width: 280 },
	{
		field: 'copy',
		headerName: 'Link',
		width: 150,
		sortable: false,
		renderCell: ({ row }) => <CopyButton url={row.url} />,
	},
	{ field: 'url', headerName: 'Address', flex: 1, minWidth: 300 },
];

export default function ImageUrl() {
	const [rows, setRows] = useState([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');
	const [result, setResult] = useState(null);

	const loadImages = useCallback(async () => {
		try {
			const { items } = await listAll(ref(storage, process.env.REACT_APP_FIREBASE_STORAGE_PATH));
			setRows(
				await Promise.all(
					items.map(async (item) => ({
						id: item.fullPath,
						name: item.name,
						url: await getDownloadURL(item),
					}))
				)
			);
			setError('');
		} catch (err) {
			console.error(err);
			setError('The images could not be loaded. Please try again later.');
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		loadImages();
	}, [loadImages]);

	const columns = useMemo(() => {
		const remove = async ({ id, name }) => {
			const question = `Remove "${name}"? It will also disappear from newsletters you already sent with it. This cannot be undone.`;
			if (!window.confirm(question)) return;
			setResult(null);
			try {
				await deleteObject(ref(storage, id));
				setRows((current) => current.filter((row) => row.id !== id));
				setResult({ severity: 'success', text: `${name} is removed.` });
			} catch (err) {
				console.error(err);
				setResult({ severity: 'error', text: `${name} was not removed. Please try again.` });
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
					<Button size="small" color="error" aria-label={`Remove ${row.name}`} onClick={() => remove(row)}>
						Remove
					</Button>
				),
			},
		];
	}, []);

	return (
		<>
			<Typography sx={{ mb: 2 }}>
				Upload a picture, then copy its link into the newsletter's Image link box.
			</Typography>
			<UploadButton onUploaded={loadImages} existingNames={rows.map(({ name }) => name)} />
			{error && <Alert severity="error">{error}</Alert>}
			{result && (
				<Alert severity={result.severity} sx={{ mt: 2 }}>
					{result.text}
				</Alert>
			)}
			<Box sx={{ height: 640, mt: 2, backgroundColor: 'white' }}>
				<DataGrid rows={rows} columns={columns} loading={loading} disableRowSelectionOnClick />
			</Box>
		</>
	);
}
