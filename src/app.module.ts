import { Module } from '@nestjs/common';
import { ApiCommand } from './commands/api/ApiCommand';
import { CmdCommand } from './commands/cmd/CmdCommand';
import { ConfigCommand } from './commands/config/ConfigCommand';
import { VersionCommand } from './commands/VersionCommand';
import { WalletCommand } from './commands/wallet/WalletCommand';
import { ConfigModule } from '@nestjs/config';
import { ConfirmQuestion } from './questions/ConfirmQuestion';
import { ContentExporter } from './services/ContentExporter';
import { MagicPipConvert } from './questions/MagicPipConvert';

@Module({
  imports: [ConfigModule.forRoot()],
  controllers: [],
  providers: [
    VersionCommand,
    ...ApiCommand.registerWithSubCommands(),
    ...CmdCommand.registerWithSubCommands(),
    ...WalletCommand.registerWithSubCommands(),
    ...ConfigCommand.registerWithSubCommands(),
    ConfirmQuestion,
    ContentExporter,
    MagicPipConvert,
  ],
})
export class AppModule {}
