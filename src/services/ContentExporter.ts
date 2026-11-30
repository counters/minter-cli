import { Injectable } from '@nestjs/common';
import { JsonPatches } from '../utils/JsonPatches';
import { search } from 'jmespath';
import { MagicPipConvert } from '../questions/MagicPipConvert';

@Injectable()
export class ContentExporter {
  print(
    result: Record<string, any> | string,
    skip_pip2bip: boolean,
    options: {
      patch?: string;
      patches: boolean;
      pretty: boolean;
    },
  ) {
    let out: unknown;
    if (options.patches) {
      new JsonPatches().printPropertyNames(result);
      return;
    }
    if (options.patch && options.patch.length > 0) {
      out = search(result, options.patch) as unknown;
    } else {
      out = result;
    }
    if (!skip_pip2bip) out = new MagicPipConvert().mbPipToBip(out);
    if (typeof out === 'string') {
      process.stdout.write(options.pretty ? out + '\n' : out);
    } else {
      process.stdout.write(this.stringify(out, options.pretty ? 2 : undefined));
    }
  }

  // JSON.stringify without util.inspect depth limit, BigInt-safe
  private stringify(value: unknown, space?: number): string {
    const json: string | undefined = JSON.stringify(
      value,
      (_key: string, val: unknown) =>
        typeof val === 'bigint' ? val.toString() : val,
      space,
    );
    if (json === undefined) return '';
    return space ? json + '\n' : json;
  }
}
