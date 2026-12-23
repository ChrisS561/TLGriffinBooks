import * as React from 'react';
import { DataGrid } from '@mui/x-data-grid';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import { ref, listAll, getDownloadURL } from 'firebase/storage';
import UploadButton from './UploadButton';
import { storage } from '../../Firebase/Firebase';



const columns = [
	{ field: 'id', headerName: 'ID', width: 200 },
	{ field: 'name', headerName: 'Name', width: 400 },
	{ field: 'url', headerName: 'URL', width: 2000 },
];

export default function ImageUrl(props) {
	const [rows, setRows] = React.useState([]);
	const [loading, setLoading] = React.useState(true);
	const [error, setError] = React.useState('');

	const getData = React.useCallback(async () => {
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

	React.useEffect(() => {
		getData();
	}, [getData]);

	return loading ? (
		<Box
			sx={{
				display: 'flex',
				justifyContent: 'center',
				alignItems: 'center',
				height: '100vh',
			}}
		>
			<CircularProgress size={100} />
		</Box>
	) : (
		<>
		<UploadButton onUploaded={getData} />
			{error && <Alert severity="error">{error}</Alert>}
			<div style={{ height: '100vh', width: '100%' }}>
				<DataGrid
					rows={rows}
					columns={columns}
					pageSize={10}
					checkboxSelection
				/>
			</div>
		</>
	);
}
