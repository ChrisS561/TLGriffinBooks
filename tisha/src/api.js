const API_URL =
	process.env.REACT_APP_API_URL ||
	'https://us-central1-tlgriffinbooks.cloudfunctions.net/api/api';

const DEFAULT_ERROR = 'Something went wrong. Please try again later.';

/** Sends JSON to the server. Throws an Error with a readable message on failure, and the
 * server's `status` if it answered. */
export async function postToApi(path, body, idToken) {
	let response;
	try {
		response = await fetch(`${API_URL}${path}`, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				...(idToken && { Authorization: `Bearer ${idToken}` }),
			},
			body: JSON.stringify(body),
		});
	} catch {
		throw new Error('Could not reach the server. Please check your connection and try again.');
	}
	const data = await response.json().catch(() => ({}));
	if (!response.ok || !data.success) {
		throw Object.assign(new Error(data.error || DEFAULT_ERROR), { status: response.status });
	}
	return data;
}
