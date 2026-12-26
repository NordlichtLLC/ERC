import pino from 'pino';

export const logger = pino({
	level: 'debug',
	transport: {
		target: 'pino-pretty',
		options: {
			ignore: '',
			colorize: true,
			translateTime: 'yyyy-mm-dd HH:MM:ss.l',
		},
	},
});
