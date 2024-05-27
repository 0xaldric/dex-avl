import { Address, beginCell, Cell, Contract, ContractProvider, Sender, SendMode } from '@ton/core';

export class LPWallet implements Contract {
	constructor(
		readonly address: Address,
		readonly init?: { code: Cell; data: Cell }
	) {}

	static createFromAddress(address: Address) {
		return new LPWallet(address);
	}

	async sendDeploy(provider: ContractProvider, via: Sender, value: bigint) {
		await provider.internal(via, {
			value,
			sendMode: SendMode.PAY_GAS_SEPARATELY,
			body: beginCell().endCell(),
		});
	}

	async getBalance(provider: ContractProvider): Promise<bigint> {
		const res = await provider.get('get_wallet_data', []);
		return res.stack.readBigNumber();
	}

	static burnMessage(jetton_amount: bigint, responseAddress: Address, customPayload: Cell | null) {
		return beginCell()
			.storeUint(0x595f07bc, 32)
			.storeUint(0, 64) // op, queryId
			.storeCoins(jetton_amount)
			.storeAddress(responseAddress)
			.storeMaybeRef(customPayload)
			.endCell();
	}

	async sendBurn(
		provider: ContractProvider,
		via: Sender,
		value: bigint,
		jetton_amount: bigint,
		responseAddress: Address,
		customPayload: Cell | null
	) {
		await provider.internal(via, {
			sendMode: SendMode.PAY_GAS_SEPARATELY,
			body: LPWallet.burnMessage(jetton_amount, responseAddress, customPayload),
			value: value,
		});
	} 
}
