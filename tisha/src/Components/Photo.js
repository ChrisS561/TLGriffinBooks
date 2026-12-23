import React from 'react';
import portraitSmall from '../images/author-portrait-640.webp';
import portraitLarge from '../images/author-portrait-1200.webp';
import signingSmall from '../images/book-signing-640.webp';
import signingLarge from '../images/book-signing-1200.webp';
import bridgeSmall from '../images/author-bridge-640.webp';
import bridgeLarge from '../images/author-bridge-1200.webp';
import cover from '../images/book-cover.webp';

const PHOTOS = {
	portrait: {
		small: portraitSmall,
		large: portraitLarge,
		width: 1200,
		height: 1588,
		alt: 'T.L. Griffin resting her chin on her hands and smiling',
	},
	signing: {
		small: signingSmall,
		large: signingLarge,
		width: 1200,
		height: 1600,
		alt: "T.L. Griffin holding A Woman's Worth at a book signing table",
	},
	bridge: {
		small: bridgeSmall,
		large: bridgeLarge,
		width: 1200,
		height: 1800,
		alt: 'T.L. Griffin in a white suit, smiling on a wooden bridge',
	},
};

/** `priority` is for photos visible as soon as the page opens. */
export function Photo({ name, className, priority }) {
	const { small, large, width, height, alt } = PHOTOS[name];
	return (
		<img
			className={className}
			src={large}
			srcSet={`${small} 640w, ${large} 1200w`}
			sizes="(min-width: 768px) 50vw, 100vw"
			width={width}
			height={height}
			alt={alt}
			loading={priority ? 'eager' : 'lazy'}
		/>
	);
}

export function BookCover() {
	return (
		<img
			className="cover"
			src={cover}
			width="608"
			height="882"
			alt="Cover of A Woman's Worth by T.L. Griffin"
		/>
	);
}
