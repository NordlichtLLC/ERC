import { createHash, randomBytes, randomUUID } from 'node:crypto'

export class cryptoWrapper {
    static getUUID() {
        return randomUUID();
    }

    static getToken() {
        return randomBytes(32).toString('hex');
    }

    static getHashedToken(token: string) {
        return createHash('sha256').update(token).digest('hex');
    }
}