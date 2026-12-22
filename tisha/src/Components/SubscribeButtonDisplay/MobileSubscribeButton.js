import * as React from 'react';
import Button from '@mui/material/Button';
import { Box } from '@mui/material';

export default function MobileSubscribeButton(props) {
	const { handleOpen } = props;
	return (
		<>
			<Box
				sx={{ display: { xs: 'flex', sm: 'none' }, justifyContent: 'center' }}
			>
				<Button
					onClick={handleOpen}
					sx={{
						my: 2,
						color: '#72320A',
						fontSize: 15,
						fontFamily: 'inter',
						margin: '1rem',
					}}
				>
					Subscribe
				</Button>
			</Box>
		</>
	);
}
