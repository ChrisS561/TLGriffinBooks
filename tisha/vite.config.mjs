import { defineConfig, loadEnv, transformWithOxc } from 'vite';
import react from '@vitejs/plugin-react';

/** The React files in src end in .js, which Vite expects to be plain JavaScript. */
const jsxInJs = {
	name: 'jsx-in-js',
	enforce: 'pre',
	transform(code, id) {
		if (!/\/src\/.*\.js$/.test(id)) return null;
		return transformWithOxc(code, id, { lang: 'jsx', jsx: { runtime: 'automatic' } });
	},
};

export default defineConfig(({ mode }) => {
	// Settings keep the REACT_APP_ names they already have in Netlify.
	const settings = Object.entries(loadEnv(mode, process.cwd(), 'REACT_APP_'));
	return {
		plugins: [jsxInJs, react()],
		define: {
			...Object.fromEntries(
				settings.map(([name, value]) => [`process.env.${name}`, JSON.stringify(value)])
			),
			'process.env': '({})', // any setting that is missing reads as undefined
		},
		server: { port: 3000 },
		build: { outDir: 'build' },
		test: { environment: 'jsdom' },
	};
});
