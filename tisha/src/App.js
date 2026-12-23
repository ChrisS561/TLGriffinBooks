import { lazy, Suspense } from 'react';
import AppCoverpage from './AppCoverpage';
import { Routes, Route } from 'react-router-dom';
import WomansWorth from './Pages/WomansWorth';
import Events from './Pages/UpcomingEvents';
import About from './Pages/About';
import PreviewPage from './Pages/PreviewPage';
import SuccessPayment from './StripeFrontend/SuccessPayment';
import FailedPayment from './StripeFrontend/FailedPayment';
import NotFound from './Pages/NotFound';

// Loaded only when opened, so visitors don't download the dashboard or Firebase.
const SignIn = lazy(() => import('./Components/Login/Signin'));
const Dashboard = lazy(() => import('./Components/Dashboard/Dashboard'));
const Unsubscribe = lazy(() => import('./Components/Dashboard/Unsubscribe'));

function App() {
	return (
		<Suspense fallback={null}>
			<Routes>
				<Route path="/" element={<AppCoverpage />} />
				<Route path="/about" element={<About />} />
				<Route path="/preview" element={<PreviewPage />} />
				<Route path="/upcoming-events" element={<Events />} />
				<Route path="/a-womans-worth" element={<WomansWorth />} />
				<Route path="/success" element={<SuccessPayment />} />
				<Route path="/failed" element={<FailedPayment />} />
				<Route path="/signin" element={<SignIn />} />
				<Route path="/dashboard" element={<Dashboard />} />
				<Route path="/unsubscribe" element={<Unsubscribe />} />
				<Route path="*" element={<NotFound />} />
			</Routes>
		</Suspense>
	);
}

export default App;
