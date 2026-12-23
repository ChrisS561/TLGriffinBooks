import { useState } from 'react';

/**
 * Keeps a form's values and its error messages.
 *
 * @param {object} initial Starting value of each field.
 * @param {object} rules One check from validation.js for each field.
 */
export default function useForm(initial, rules) {
	const [values, setValues] = useState(initial);
	const [errors, setErrors] = useState({});

	/** Also clears the field's error, so it goes away as soon as someone starts fixing it. */
	const change = ({ target }) => {
		setValues((current) => ({ ...current, [target.name]: target.value }));
		setErrors((current) => ({ ...current, [target.name]: '' }));
	};

	const reset = (next = initial) => {
		setValues(next);
		setErrors({});
	};

	/** Shows every problem at once and moves to the first one. Returns true when there are none. */
	const validate = (formElement) => {
		const found = Object.fromEntries(
			Object.entries(rules).map(([name, check]) => [name, check(values[name])])
		);
		setErrors(found);
		const firstBad = Object.keys(found).find((name) => found[name]);
		if (firstBad) formElement.elements[firstBad]?.focus();
		return !firstBad;
	};

	return { values, errors, change, reset, validate };
}
