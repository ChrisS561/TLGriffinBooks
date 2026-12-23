import React from 'react';

/** Shows a way forward when a page crashes, instead of a blank screen. */
export default class ErrorBoundary extends React.Component {
	state = { failed: false };

	static getDerivedStateFromError() {
		return { failed: true };
	}

	componentDidCatch(error) {
		console.error(error);
	}

	render() {
		if (!this.state.failed) return this.props.children;
		return (
			<main className="site section--top message">
				<div className="wrap stack">
					<h1>Something went wrong</h1>
					<p className="lead" role="alert">
						This page didn’t load properly. Reloading it usually helps.
					</p>
					<div className="actions">
						<button type="button" className="btn" onClick={() => window.location.reload()}>
							Reload the page
						</button>
						<a className="btn btn--outline" href="/">
							Back to home
						</a>
					</div>
				</div>
			</main>
		);
	}
}
