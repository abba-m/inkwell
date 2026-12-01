import { defineEnvVars } from '@sveltejs/kit/env';

// Both optional: unset locally (falls back to a local SQLite file), set on
// Netlify to point at a Turso database instead. `schema` returning
// `undefined` for a missing value is what makes the variable optional.
export const variables = defineEnvVars({
	TURSO_DATABASE_URL: {
		schema: (value) => value || undefined
	},
	TURSO_AUTH_TOKEN: {
		schema: (value) => value || undefined
	}
});
