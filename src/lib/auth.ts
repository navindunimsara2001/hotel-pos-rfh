export interface Session {
	user: {
		name: string;
		role: string;
		image?: string;
	};
}

export function getSession(): Session {
	return {
		user: {
			name: "John Doe",
			role: "Administrator",
		},
	};
}
