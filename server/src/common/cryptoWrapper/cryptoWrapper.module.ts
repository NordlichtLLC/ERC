import { Global, Module } from '@nestjs/common';
import { CryptoWrapperService } from './cryptoWrapper.service.ts';

@Global()
@Module({
    providers: [CryptoWrapperService],
    exports: [CryptoWrapperService],
})
export class CryptoWrapperModule {}
