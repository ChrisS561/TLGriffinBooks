import React, { useRef, useState } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import { ref, uploadBytes } from 'firebase/storage';
import { storage } from '../../Firebase/Firebase';

// Pictures every common email app can show. storage.rules has the same list and limit.
const TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
const MAX_MB = 5;

function findProblem(file) {
	if (!TYPES.includes(file.type)) {
		return `${file.name} can’t be used. Please choose a JPG, PNG, GIF or WebP picture.`;
	}
	if (file.size > MAX_MB * 1024 * 1024) {
		return `${file.name} is too large. Please choose a picture under ${MAX_MB} MB.`;
	}
	return '';
}

export default function UploadButton({ onUploaded, existingNames }) {
	const picker = useRef(null);
	const [uploading, setUploading] = useState(false);
	const [result, setResult] = useState(null);

	const upload = async ({ target }) => {
		const [file] = target.files;
		target.value = ''; // so the same file can be picked again
		if (!file) return;
		setResult(null);
		const problem = findProblem(file);
		if (problem) {
			setResult({ severity: 'error', text: problem });
			return;
		}
		if (
			existingNames.includes(file.name) &&
			!window.confirm(`Replace the picture already called "${file.name}"? The old one can't be brought back.`)
		) {
			return;
		}

		setUploading(true);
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
			<Button variant="contained" disabled={uploading} onClick={() => picker.current.click()}>
				{uploading ? 'Uploading…' : 'Upload a picture'}
			</Button>
			<input
				ref={picker}
				type="file"
				aria-label="Picture"
				accept={TYPES.join()}
				hidden
				onChange={upload}
			/>
			{result && (
				<Alert severity={result.severity} sx={{ mt: 2 }}>
					{result.text}
				</Alert>
			)}
		</>
	);
}
