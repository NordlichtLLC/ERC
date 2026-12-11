type linkType = 'server' | 'client';

export function linkGenerator(type: linkType, path: string): string {
	const env = process.env;

    const host = type === 'server'
        ? env.SERVER_HOST
        : env.CLIENT_HOST;

    const port = type === 'server'
        ? env.SERVER_PORT
        : env.CLIENT_PORT;

    const protocol = type === 'server'
        ? env.SERVER_PROTOCOL
        : env.CLIENT_PROTOCOL;

	return `${protocol}://${host}:${port}/${path}`;
}
