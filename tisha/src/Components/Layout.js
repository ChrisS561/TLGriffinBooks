import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigationType } from 'react-router-dom';
import usePageTitle from '../usePageTitle';
import Newsletter from './Newsletter';

const PAGES = [
	{ to: '/', label: 'Home' },
	{ to: '/about', label: 'About' },
	{ to: '/a-womans-worth', label: 'The book' },
	{ to: '/upcoming-events', label: 'Events' },
];

export const CONTACT_EMAIL = 'tisha@tlgriffinbooks.com';

function Header({ signup }) {
	const [open, setOpen] = useState(false);
	const close = () => setOpen(false);

	return (
		<header className="header">
			<div className="wrap header__bar">
				<Link className="brand" to="/" onClick={close}>
					T.L. Griffin
				</Link>
				<button
					type="button"
					className="menu-button"
					aria-expanded={open}
					aria-controls="main-menu"
					onClick={() => setOpen(!open)}
				>
					{open ? 'Close' : 'Menu'}
				</button>
				{/* On phones the menu opens below the bar; see .nav--open */}
				<nav id="main-menu" className={open ? 'nav nav--open' : 'nav'} aria-label="Main">
					{PAGES.map(({ to, label }) => (
						<NavLink key={to} to={to} end onClick={close}>
							{label}
						</NavLink>
					))}
					<Link to={signup ? '#newsletter' : '/#newsletter'} onClick={close}>
						Subscribe
					</Link>
				</nav>
			</div>
		</header>
	);
}

function Footer() {
	return (
		<footer className="footer">
			<div className="wrap">
				<div className="footer__row">
					<Link className="brand" to="/">
						T.L. Griffin
					</Link>
					<nav aria-label="Footer">
						{PAGES.map(({ to, label }) => (
							<Link key={to} to={to}>
								{label}
							</Link>
						))}
						<a href={`mailto:${CONTACT_EMAIL}`}>Contact me</a>
						<Link to="/signin">Login</Link>
					</nav>
				</div>
				<p>© {new Date().getFullYear()} T.L. Griffin. All rights reserved.</p>
			</div>
		</footer>
	);
}

/**
 * Header, newsletter signup and footer around every public page.
 * `signup={false}` leaves the newsletter form out, for pages that have a form of their own.
 */
export default function Layout({ title, signup = true, children }) {
	const main = useRef(null);
	const arrivedBy = useNavigationType();
	usePageTitle(title);

	const { pathname, hash, key } = useLocation();

	useEffect(() => {
		const target = hash && document.getElementById(hash.slice(1));
		if (target) {
			target.scrollIntoView();
		} else {
			window.scrollTo(0, 0);
			// Screen readers start reading the new page, as they would after a normal page load.
			if (arrivedBy !== 'POP') main.current.focus({ preventScroll: true });
		}
	}, [pathname, hash, key, arrivedBy]);

	return (
		<div className="site">
			<a className="skip-link" href="#main">
				Skip to the page
			</a>
			<Header signup={signup} />
			<main id="main" ref={main} tabIndex={-1}>
				{children}
			</main>
			{signup && <Newsletter />}
			<Footer />
		</div>
	);
}
