import { CompilerConfig } from '@ton/blueprint';

export const compile: CompilerConfig = {
  lang: 'func',
  targets: [
    'contracts/common/stdlib.fc',
    'contracts/common/gas.fc',
    'contracts/common/jetton-utils.fc',
    'contracts/common/messages.fc',
    'contracts/common/utils.fc',
    'contracts/common/errors.fc',
    'contracts/common/params.fc',
    'contracts/common/lp_account-utils.fc',
    'contracts/common/lp_wallet-utils.fc',
    'contracts/common/op.fc',
    'contracts/common/storage.fc',
    'contracts/common/avl-tree.fc',
    'contracts/helper/pay.fc',
    'contracts/pool/utils.fc',
    'contracts/pool/amm.fc',
    'contracts/pool/get.fc',
    'contracts/router/utils.fc',
    'contracts/router/wallet-calls.fc',
    'contracts/router/lp_wallet-calls.fc',
    'contracts/router/lp_account-calls.fc',
    'contracts/router/get.fc',
    'contracts/router/admin-calls.fc',
    'contracts/router/router.fc'
  ]
};
