import { Routes, Route } from 'react-router-dom';
import Home from './Pages/Home';
import Book from './Pages/Book';
import Events from './Pages/Events';
import About from './Pages/About';
import Preview from './Pages/Preview';
import { NotFound, PaymentFailed, PaymentSuccess } from './Pages/Message';
import SignIn from './Components/Login/Signin';
import Dashboard from './Components/Dashboard/Dashboard';
import Unsubscribe from './Components/Dashboard/Unsubscribe';

function App() {
	return (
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
			<Route path="/unsubscribe" element={<Unsubscribe />} />
			<Route path="*" element={<NotFound />} />
		</Routes>
	);
}

export default App;
