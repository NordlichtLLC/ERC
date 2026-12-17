import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto'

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

    static compareToken(hash: string, input: string): boolean {
        const inputHash = createHash('sha256').update(input).digest();
        const storedHash = Buffer.from(hash, 'hex');

        return storedHash.length === inputHash.length && timingSafeEqual(storedHash, inputHash);
    }
}