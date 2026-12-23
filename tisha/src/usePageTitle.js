import { useEffect } from 'react';

const SITE_TITLE = "T.L. Griffin | Author of A Woman's Worth";

export default function usePageTitle(title) {
	useEffect(() => {
		document.title = title ? `${title} | T.L. Griffin` : SITE_TITLE;
	}, [title]);
}
