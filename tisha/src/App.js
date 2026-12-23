import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import Home from './Pages/Home';
import Book from './Pages/Book';
import Events from './Pages/Events';
import About from './Pages/About';
import Preview from './Pages/Preview';
import Confirm from './Pages/Confirm';
import Unsubscribe from './Pages/Unsubscribe';
import ErrorBoundary from './Components/ErrorBoundary';
import { NotFound, PaymentFailed, PaymentSuccess } from './Pages/Message';

// Loaded only when opened, so visitors don't download the dashboard or Firebase.
const SignIn = lazy(() => import('./Components/Login/Signin'));
const Dashboard = lazy(() => import('./Components/Dashboard/Dashboard'));

function App() {
	return (
		<ErrorBoundary>
			<Suspense fallback={<p className="loading" role="status">Loading…</p>}>
				<Routes>
					<Route path="/" element={<Home />} />
					<Route path="/about" element={<About />} />
					<Route path="/preview" element={<Preview />} />
					<Route path="/upcoming-events" element={<Events />} />
					<Route path="/a-womans-worth" element={<Book />} />
					<Route path="/success" element={<PaymentSuccess />} />
					<Route path="/failed" element={<PaymentFailed />} />
					<Route path="/signin" element={<SignIn />} />
					<Route path="/dashboard" element={<Dashboard />} />
					<Route path="/confirm" element={<Confirm />} />
					<Route path="/unsubscribe" element={<Unsubscribe />} />
					<Route path="*" element={<NotFound />} />
				</Routes>
			</Suspense>
		</ErrorBoundary>
	);
}

export default App;
