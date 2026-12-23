// Inside PreviewEmail component
import React from 'react';
import { Typography, Paper, Grid } from '@mui/material';

const NewsletterPreviewEmail = ({ name, message, image }) => {
	const createMarkup = (html) => {
		return { __html: html };
	};

	return (
		<Grid container justifyContent="center" spacing={2} mb={5}>
			<Grid item xs={12} md={8} lg={6}>
				<Paper
					elevation={3}
					style={{
						padding: '2%',
						border: '1px solid #e0e0e0',
						borderRadius: 5,
						boxShadow: '0 4px 8px rgba(0, 0, 0, 0.1)',
					}}
				>
					{/* Dynamic Image */}
					<div style={{ textAlign: 'center' }}>
						<img
							src={image}
							alt="T.L. Griffin's newsletter"
							height="300"
							width="600"
							style={{ margin: 'auto', maxWidth: '100%', height: 'auto' }}
						/>
					</div>

					{/* Dynamic Message */}
					<Typography
						paragraph
						style={{
							fontFamily: 'sans-serif',
							fontSize: 16,
							lineHeight: 1.6,
							color: '#46250F',
							textAlign: 'left',
							padding: '2%',
						}}
					>
						{name},
					</Typography>
					<Typography
						paragraph
						style={{
							fontFamily: 'sans-serif',
							fontSize: 16,
							lineHeight: 1.6,
							color: '#46250F',
							textAlign: 'left',
							padding: '2%',
						}}
						dangerouslySetInnerHTML={createMarkup(message)}
					/>

					{/* Footer */}
					<Typography
						style={{
							textAlign: 'center',
							padding: '4% 0',
							fontFamily: 'sans-serif',
							fontSize: 13,
							lineHeight: 1.2,
							color: '#46250F',
						}}
					>
						You received this email because you signed up for T.L. Griffin's newsletter.
						<br />
						<br />
						Follow along on{' '}
						<a
							href="https://www.facebook.com/tisha.griffin.969"
							style={{ color: '#72320A', textDecoration: 'underline' }}
						>
							Facebook
						</a>
						<br />
						<br />
						<a
							href="/unsubscribe"
							style={{ color: '#72320A', textDecoration: 'underline' }}
						>
							Unsubscribe
						</a>
					</Typography>
				</Paper>
			</Grid>
		</Grid>
	);
};

export default NewsletterPreviewEmail;
