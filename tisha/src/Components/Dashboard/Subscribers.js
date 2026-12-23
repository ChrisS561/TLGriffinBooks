import React, { useEffect, useState } from 'react';
import { DataGrid } from '@mui/x-data-grid';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../../Firebase/Firebase';

const columns = [
	{ field: 'firstName', headerName: 'First name', width: 180 },
	{ field: 'lastName', headerName: 'Last name', width: 180 },
	{ field: 'email', headerName: 'Email', flex: 1, minWidth: 240 },
];

export default function Subscribers() {
	const [rows, setRows] = useState([]);
	const [status, setStatus] = useState('loading');

	useEffect(() => {
		getDocs(collection(db, 'users'))
			.then(({ docs }) => {
				setRows(
					docs.map((doc) => {
						const { firstname, lastname, email } = doc.data();
						return { id: doc.id, firstName: firstname, lastName: lastname, email };
					})
				);
				setStatus('ready');
			})
			.catch((error) => {
				console.error(error);
				setStatus('failed');
			});
	}, []);

	if (status === 'failed') {
		return <Alert severity="error">The subscribers could not be loaded. Please try again later.</Alert>;
	}
	return (
		<>
			{status === 'ready' && <Typography sx={{ mb: 2 }}>{rows.length} subscribers</Typography>}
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
