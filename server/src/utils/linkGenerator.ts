type linkType = 'server' | 'client';

const env = process.env;

const client_host = env.CLIENT_HOST;
const client_port = env.CLIENT_PORT;
const client_protocol = env.CLIENT_PROTOCOL;

const server_host = env.SERVER_HOST;
const server_port = env.SERVER_PORT;
const server_protocol = env.SERVER_PROTOCOL;

export function linkGenerator(type: linkType, path: string): string {
	return type === 'server'
		? `${server_protocol}://${server_host}:${server_port}/${path}`
		: `${client_protocol}://${client_host}:${client_port}/${path}`;
}
