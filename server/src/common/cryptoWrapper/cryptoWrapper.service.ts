import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto'
import { Injectable } from '@nestjs/common';

@Injectable()
export class CryptoWrapperService {
    getUUID() {
        return randomUUID();
    }

    getToken() {
        return randomBytes(32).toString('hex');
    }

    getHashedToken(token: string) {
        return createHash('sha256').update(token).digest('hex');
    }

    compareToken(hash: string, input: string): boolean {
        const inputHash = createHash('sha256').update(input).digest();
        const storedHash = Buffer.from(hash, 'hex');

        return storedHash.length === inputHash.length && timingSafeEqual(storedHash, inputHash);
    }
}
