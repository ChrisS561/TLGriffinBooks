import React, { useState } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import { ref, uploadBytes } from 'firebase/storage';
import { storage } from '../../Firebase/Firebase';

export default function UploadButton({ onUploaded, existingNames }) {
	const [uploading, setUploading] = useState(false);
	const [result, setResult] = useState(null);

	const upload = async ({ target }) => {
		const [file] = target.files;
		target.value = ''; // so the same file can be picked again
		if (!file) return;
		if (
			existingNames.includes(file.name) &&
			!window.confirm(`Replace the picture already called "${file.name}"? The old one can't be brought back.`)
		) {
			return;
		}

		setUploading(true);
		setResult(null);
		try {
			const path = [process.env.REACT_APP_FIREBASE_STORAGE_PATH, file.name].filter(Boolean).join('/');
			await uploadBytes(ref(storage, path), file);
			setResult({ severity: 'success', text: `${file.name} is uploaded.` });
			onUploaded();
		} catch (error) {
			console.error(error);
			setResult({ severity: 'error', text: `${file.name} did not upload. Please try again.` });
		} finally {
			setUploading(false);
		}
	};

	return (
		<>
			<Button component="label" variant="contained" disabled={uploading}>
				{uploading ? 'Uploading…' : 'Upload a picture'}
				<input type="file" accept="image/*" hidden onChange={upload} />
			</Button>
			{result && (
				<Alert severity={result.severity} sx={{ mt: 2 }}>
					{result.text}
				</Alert>
			)}
		</>
	);
}
