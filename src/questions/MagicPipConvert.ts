import { ConvertAmount } from 'minter-typescript-sdk';
import { Injectable } from '@nestjs/common';

@Injectable()
export class MagicPipConvert {
  private minLength = 12;
  private convertAmount = new ConvertAmount();

  mbPipToBip(input: unknown): unknown {
    if (Array.isArray(input)) {
      return input.map((item) => this.mbPipToBip(item));
    } else if (typeof input === 'object' && input !== null) {
      const source = input as Record<string, unknown>;
      const result: Record<string, unknown> = {};
      for (const key in source) {
        if (Object.prototype.hasOwnProperty.call(source, key)) {
          result[key] = this.mbPipToBip(source[key]);
        }
      }
      return result;
    } else if (typeof input === 'string') {
      if (/^\d+$/.test(input) && input.length >= this.minLength) {
        return this.convertAmount.toBip(input);
      }
    }
    return input;
  }
}
