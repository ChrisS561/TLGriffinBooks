import React from 'react';
import Layout from '../Components/Layout';
import { BookCover } from '../Components/Photo';
import { BuyButton, LinkButton } from '../Components/Buttons';

export default function Book() {
	return (
		<Layout title="A Woman’s Worth">
			<section className="section--taupe section--top">
				<div className="wrap split split--book">
					<BookCover />
					<div className="stack">
						<h1>A Woman’s Worth</h1>
						<p className="lead">An autobiography by T.L. Griffin</p>
						<div className="actions">
							<BuyButton />
							<LinkButton to="/preview" outline>
								Read a preview
							</LinkButton>
						</div>
					</div>
				</div>
			</section>

			<section className="section">
				<div className="wrap split split--book split--start">
					<h2>About the book</h2>
					<div className="stack">
						<p className="lead">
							In this moving autobiography, T.L. Griffin looks back on the people and
							experiences that shaped her life, and on her walk with God.
						</p>
						<p>
							Griffin believes that every person we meet has a purpose in our lives, whether
							for a moment or a lifetime. God places each of them in our path to help us
							grow, learn, and make a difference.
						</p>
						<p>
							A Woman’s Worth is a call to reach out to someone in need and to be a light for
							others in their darkest moments. It is also a reminder never to judge people by
							how they look, because we may be entertaining angels without knowing it.
						</p>
						<p>
							Read it to feel uplifted and hopeful, and to meet each day with gratitude and a
							renewed sense of purpose.
						</p>
						<BuyButton />
					</div>
				</div>
			</section>
		</Layout>
	);
}
