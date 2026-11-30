import { ConfigMinterService } from '../config/minter/config-minter.service';
import MinterApi from 'minter-typescript-sdk';
import MinterType from '../config/minter/MinterType';
import { GetMinterApi } from './GetMinterApi';
import { getStatus } from './GetStatus';

export class MinterApiService extends GetMinterApi {
  private extConfig: ConfigMinterService;
  private readonly minterConf: MinterType;
  private readonly minterApi: MinterApi;
  constructor(config_file: string) {
    super();

    this.extConfig = new ConfigMinterService(config_file);

    this.minterConf = this.extConfig.minter();
    this.minterApi = this.getMinterApi(this.minterConf);
  }

  api(): MinterApi {
    return this.minterApi;
  }

  status(): Promise<Record<string, any>> {
    return getStatus(this.minterConf);
  }

  candidate(
    candidate: string,
    notShowStakes: boolean | null = null,
    height: number | null = null,
  ) {
    // console.log('MinterApiService candidate');
    void this.minterApi
      .getCandidateGrpc(candidate, notShowStakes, height)
      .then((result) => {
        // console.log(r.toObject())
        const param = 'status';
        console.warn(result[param]);
      });
  }
}
