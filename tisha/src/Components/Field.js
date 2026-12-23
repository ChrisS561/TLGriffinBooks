import React, { useId } from 'react';

/** A labelled box for the public pages, with its error message right below it. */
export default function Field({ label, error, children, ...input }) {
	const id = useId();
	return (
		<div className="field">
			<label htmlFor={id}>{label}</label>
			<input
				id={id}
				aria-required="true"
				aria-invalid={Boolean(error)}
				aria-describedby={error ? `${id}-error` : undefined}
				{...input}
			/>
			{error && (
				<p className="form__error" id={`${id}-error`}>
					{error}
				</p>
			)}
			{children}
		</div>
	);
}
