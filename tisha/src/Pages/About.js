import React from 'react';
import Layout from '../Components/Layout';
import { Photo } from '../Components/Photo';
import { LinkButton } from '../Components/Buttons';

export default function About() {
	return (
		<Layout title="About the author">
			<section className="section--top">
				<div className="wrap split split--start">
					<Photo name="portrait" className="photo-tall" priority />
					<div className="stack">
						<h1>T.L. Griffin</h1>
						<p className="lead">
							T.L. Griffin is a writer from Wichita Falls, Texas, who now calls Austin home.
							She has been a nurse for more than two decades, work that has deepened her
							compassion and her empathy for others.
						</p>
						<p>
							Her inspiration comes from the remarkable women who shaped her life: her
							mother, her aunts, and her sisters. Their unwavering support lifted her up and
							made her want to become a better person.
						</p>
						<p>
							Now she hopes to pay it forward. Through her writing, she wants to uplift and
							motivate people, and to encourage them to support one another.
						</p>
						<p>
							And a fun fact: she loves watching cartoons, a reminder that adults can find
							joy in simple pleasures too.
						</p>
						<LinkButton to="/a-womans-worth">See her book</LinkButton>
					</div>
				</div>
			</section>
		</Layout>
	);
}
