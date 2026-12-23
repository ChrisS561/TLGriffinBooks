import React, { useCallback, useEffect, useState } from 'react';
import { DataGrid } from '@mui/x-data-grid';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { getDownloadURL, listAll, ref } from 'firebase/storage';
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

const columns = [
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

	return (
		<>
			<Typography sx={{ mb: 2 }}>
				Upload a picture, then copy its link into the newsletter's Image link box.
			</Typography>
			<UploadButton onUploaded={loadImages} existingNames={rows.map(({ name }) => name)} />
			{error && <Alert severity="error">{error}</Alert>}
			<Box sx={{ height: 640, mt: 2, backgroundColor: 'white' }}>
				<DataGrid rows={rows} columns={columns} loading={loading} disableRowSelectionOnClick />
			</Box>
		</>
	);
}
