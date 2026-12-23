import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import CssBaseline from '@mui/material/CssBaseline';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import EventIcon from '@mui/icons-material/Event';
import HomeIcon from '@mui/icons-material/Home';
import ImageIcon from '@mui/icons-material/Image';
import LogoutIcon from '@mui/icons-material/Logout';
import MailIcon from '@mui/icons-material/MailOutline';
import MenuIcon from '@mui/icons-material/Menu';
import PeopleIcon from '@mui/icons-material/People';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from '../../Firebase/Firebase';
import usePageTitle from '../../usePageTitle';
import { AppBar, Drawer } from '../../Style/Styling';
import EditEvent from './EditEvent';
import Home from './Home';
import ImageUrl from './ImageURL';
import Newsletter from './Newsletter';
import Subscribers from './Subscribers';

const SCREENS = [
	{ name: 'Home', Icon: HomeIcon, Screen: Home },
	{ name: 'Create Newsletter', Icon: MailIcon, Screen: Newsletter },
	{ name: 'Event', Icon: EventIcon, Screen: EditEvent },
	{ name: 'Images', Icon: ImageIcon, Screen: ImageUrl },
	{ name: 'Subscribers', Icon: PeopleIcon, Screen: Subscribers },
];

// Only this account may read or change anything; firestore.rules has the same id.
const ADMIN_UID = 'c51rsI0jJuSD5rXpnLMyL3BQurJ2';

const theme = createTheme({ palette: { primary: { main: '#72320A' } } });

export default function Dashboard() {
	const isPhone = useMediaQuery('(max-width:599.95px)', { noSsr: true });
	const [open, setOpen] = useState(!isPhone);
	const [current, setCurrent] = useState(SCREENS[0]);
	const [user, setUser] = useState(null);
	const [error, setError] = useState('');
	const navigate = useNavigate();
	usePageTitle('Dashboard');

	useEffect(
		() =>
			onAuthStateChanged(auth, (signedInUser) => {
				setUser(signedInUser);
				if (!signedInUser) navigate('/signin', { replace: true });
			}),
		[navigate]
	);

	const handleSignout = () =>
		signOut(auth).catch((err) => {
			console.error(err);
			setError('You are still signed in. Please try signing out again.');
		});

	if (!user) {
		return (
			<p className="loading" role="status">
				Loading…
			</p>
		);
	}
	if (user.uid !== ADMIN_UID) {
		return (
			<main className="site section--top message">
				<div className="wrap stack">
					<h1>No access</h1>
					<p className="lead">
						{user.email} is signed in, but only T.L. Griffin’s account can open the dashboard.
					</p>
					{error && (
						<p className="form__error" role="alert">
							{error}
						</p>
					)}
					<button type="button" className="btn" onClick={handleSignout}>
						Sign out
					</button>
				</div>
			</main>
		);
	}

	const { Screen } = current;
	return (
		<ThemeProvider theme={theme}>
			<Box sx={{ display: 'flex' }}>
				<CssBaseline />
				<AppBar position="absolute" open={open}>
					<Toolbar>
						{!open && (
							<IconButton
								edge="start"
								color="inherit"
								aria-label="Open menu"
								onClick={() => setOpen(true)}
								sx={{ mr: 3 }}
							>
								<MenuIcon />
							</IconButton>
						)}
						<Typography component="h1" variant="h6" color="inherit" noWrap>
							{current.name}
						</Typography>
					</Toolbar>
				</AppBar>
				<Drawer variant="permanent" open={open}>
					<Toolbar sx={{ justifyContent: 'flex-end', px: [1] }}>
						<IconButton aria-label="Close menu" onClick={() => setOpen(false)}>
							<ChevronLeftIcon />
						</IconButton>
					</Toolbar>
					<Divider />
					<List component="nav" aria-label="Dashboard">
						{SCREENS.map((screen) => (
							<ListItemButton
								key={screen.name}
								selected={screen === current}
								aria-label={screen.name}
								onClick={() => {
									setCurrent(screen);
									if (isPhone) setOpen(false);
								}}
							>
								<ListItemIcon>
									<screen.Icon />
								</ListItemIcon>
								<ListItemText primary={screen.name} />
							</ListItemButton>
						))}
						<Divider sx={{ my: 1 }} />
						<ListItemButton aria-label="Sign out" onClick={handleSignout}>
							<ListItemIcon>
								<LogoutIcon />
							</ListItemIcon>
							<ListItemText primary="Sign out" />
						</ListItemButton>
					</List>
				</Drawer>
				<Box
					component="main"
					sx={{ backgroundColor: 'grey.100', flexGrow: 1, height: '100vh', overflow: 'auto', minWidth: 0 }}
				>
					<Toolbar />
					<Box sx={{ p: { xs: 2, sm: 3 } }}>
						{error && <Alert severity="error">{error}</Alert>}
						<Screen />
					</Box>
				</Box>
			</Box>
		</ThemeProvider>
	);
}
