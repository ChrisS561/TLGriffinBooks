import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import Newsletter from './Newsletter';

const PAGES = [
	{ to: '/', label: 'Home' },
	{ to: '/about', label: 'About' },
	{ to: '/a-womans-worth', label: 'The book' },
	{ to: '/upcoming-events', label: 'Events' },
];

export const CONTACT_EMAIL = 'tisha@tlgriffinbooks.com';

function Header() {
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
					<Link to="#newsletter" onClick={close}>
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

/** Header, newsletter signup and footer around every public page. */
export default function Layout({ children }) {
	const { pathname, hash, key } = useLocation();

	useEffect(() => {
		const target = hash && document.getElementById(hash.slice(1));
		if (target) {
			target.scrollIntoView();
		} else {
			window.scrollTo(0, 0);
		}
	}, [pathname, hash, key]);

	return (
		<div className="site">
			<Header />
			<main>{children}</main>
			<Newsletter />
			<Footer />
		</div>
	);
}
