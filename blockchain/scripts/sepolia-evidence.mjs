import { readFileSync } from 'node:fs';
import { Interface } from 'ethers';
import {
  ABI,
  SEPOLIA_CHAIN_ID,
  checkedAddress,
  inspectRegistry,
  isHash,
  openSepoliaProvider,
  readAgreement,
  sha256,
} from './sepolia-read.mjs';

const usage = `Usage (from blockchain workspace):
  node scripts/sepolia-evidence.mjs preflight SENDER RECEIVER
  node scripts/sepolia-evidence.mjs deployment CONTRACT SENDER RECEIVER DEPLOY_TX
  node scripts/sepolia-evidence.mjs lifecycle CONTRACT SENDER RECEIVER AGREEMENT_ID CREATE_TX ACCEPT_TX REVOKE_TX`;
const [mode, ...args] = process.argv.slice(2);
const abi = new Interface(ABI);

// Support the observed MetaMask single-execution delegation format.
const delegationManager = '0xdb9B1e94B5b69Df7e401DDbedE43491141047dB3';
const delegationAbi = new Interface(['function redeemDelegations(bytes[],bytes32[],bytes[])']);

function registryCallData(tx, receipt, registryAddress) {
  if (tx.to === registryAddress && receipt.to === registryAddress) {
    return { data: tx.data, path: 'direct' };
  }

  if (tx.to !== delegationManager || receipt.to !== delegationManager) {
    throw Error('Unexpected transaction destination');
  }

  const wrapped = delegationAbi.parseTransaction({ data: tx.data });
  if (
    !wrapped ||
    wrapped.name !== 'redeemDelegations' ||
    delegationAbi.encodeFunctionData(wrapped.name, [...wrapped.args]).toLowerCase() !==
      tx.data.toLowerCase()
  ) {
    throw Error('Invalid delegation payload');
  }

  const [contexts, modes, executions] = wrapped.args;

  if (
    contexts.length !== 1 ||
    modes.length !== 1 ||
    executions.length !== 1 ||
    modes[0] !== '0x' + '00'.repeat(32)
  ) {
    throw Error('Unsupported delegation execution mode');
  }

  // Single execution is packed as address (20 bytes),
  // ETH value (32 bytes), followed by contract calldata.
  const execution = executions[0];
  if (execution.length < 114) throw Error('Incomplete execution');

  const target = checkedAddress('0x' + execution.slice(2, 42));
  const value = BigInt('0x' + execution.slice(42, 106));

  if (target !== registryAddress || value !== 0n) {
    throw Error('Delegated execution target or value mismatch');
  }

  return {
    data: '0x' + execution.slice(106),
    path: 'metamask-delegated-single',
  };
}
let provider;
try {
  const required = { preflight: 2, deployment: 4, lifecycle: 7 }[mode];
  if (required === undefined || args.length !== required) throw Error('Invalid arguments');
  provider = await openSepoliaProvider();
  if (mode === 'preflight') {
    const [sender, receiver] = args.map(checkedAddress);
    if (sender === receiver) throw Error('Identical roles');
    const balances = await Promise.all([
      provider.getBalance(sender),
      provider.getBalance(receiver),
    ]);
    console.log(
      JSON.stringify(
        {
          chainId: Number(SEPOLIA_CHAIN_ID),
          sender,
          receiver,
          senderBalanceWei: balances[0].toString(),
          receiverBalanceWei: balances[1].toString(),
          note: 'Read-only balance check; no transactions sent.',
        },
        null,
        2
      )
    );
  } else {
    const [address, sender, receiver] = args;
    const inspection = await inspectRegistry(provider, address, sender, receiver);
    const { registry, ...deployment } = inspection;
    if (mode === 'deployment') {
      const txHash = args[3];
      if (!isHash(txHash)) throw Error('Invalid deployment transaction');
      const [tx, receipt] = await Promise.all([
        provider.getTransaction(txHash),
        provider.getTransactionReceipt(txHash),
      ]);
      if (
        !tx ||
        !receipt ||
        tx.chainId !== SEPOLIA_CHAIN_ID ||
        tx.to !== null ||
        receipt.status !== 1 ||
        receipt.contractAddress !== deployment.address
      )
        throw Error('Deployment receipt mismatch');
      // Archive the reviewed source and compiler ABI separately. This hash is of source bytes,
      // not a proof of compiled equivalence; check Etherscan's verified source before trusting codeHash.
      const source = readFileSync(new URL('../contracts/AgreementRegistry.sol', import.meta.url));
      console.log(
        JSON.stringify(
          {
            ...deployment,
            deploymentTx: txHash,
            deploymentBlock: receipt.blockNumber,
            deployer: tx.from,
            gasUsed: receipt.gasUsed.toString(),
            sourceSha256: sha256(source),
            explorer: `https://sepolia.etherscan.io/address/${deployment.address}#code`,
            observedAt: new Date().toISOString(),
            sourceVerification: 'Manual Etherscan check required',
            backend: {
              CHAIN_ID: '11155111',
              CONTRACT_ADDRESS: deployment.address,
              SENDER_ADDRESS: deployment.sender,
              RECEIVER_ADDRESS: deployment.receiver,
              CONTRACT_CODE_HASH: deployment.codeHash,
            },
          },
          null,
          2
        )
      );
    } else {
      const [id, ...hashes] = args.slice(3);
      if (
        !isHash(id) ||
        hashes.some((h) => !isHash(h)) ||
        new Set(hashes.map((h) => h.toLowerCase())).size !== 3
      ) {
        throw Error('Invalid lifecycle identifiers');
      }
      const specs = [
        ['createAgreement', 'AgreementCreated', deployment.sender],
        ['acceptAgreement', 'AgreementAccepted', deployment.receiver],
        ['revokeAgreement', 'AgreementRevoked', deployment.sender],
      ];
      const records = [];
      let creation;
      for (let i = 0; i < specs.length; i++) {
        const [method, event, actor] = specs[i];
        const txHash = hashes[i];
        const [tx, receipt] = await Promise.all([
          provider.getTransaction(txHash),
          provider.getTransactionReceipt(txHash),
        ]);
        if (
          !tx ||
          !receipt ||
          tx.chainId !== SEPOLIA_CHAIN_ID ||
          tx.from !== actor ||
          receipt.status !== 1 ||
          tx.value !== 0n
        ) {
          throw Error('Lifecycle transaction mismatch');
        }

        const execution = registryCallData(tx, receipt, deployment.address);
        const call = abi.parseTransaction({ data: execution.data, value: 0n });

        if (
          !call ||
          call.name !== method ||
          call.args[0].toLowerCase() !== id.toLowerCase() ||
          abi.encodeFunctionData(method, [...call.args]).toLowerCase() !==
            execution.data.toLowerCase()
        ) {
          throw Error('Unexpected transaction payload');
        }
        const matching = receipt.logs
          .filter((log) => log.address === deployment.address)
          .map((log) => {
            try {
              return abi.parseLog({ data: log.data, topics: [...log.topics] });
            } catch {
              return null;
            }
          })
          .filter((log) => log?.name === event && log.args[0].toLowerCase() === id.toLowerCase());
        if (
          matching.length !== 1 ||
          matching[0].args[1] !== (i === 0 ? deployment.receiver : actor)
        ) {
          throw Error('Unexpected lifecycle event');
        }
        const block = await provider.getBlock(receipt.blockNumber);
        if (!block?.hash || block.hash !== receipt.blockHash) throw Error('Receipt block mismatch');
        if (i === 0) {
          creation = {
            receiver: call.args[1],
            datasetHash: call.args[2],
            termsHash: call.args[3],
            expiry: call.args[4].toString(),
          };
          const e = matching[0].args;
          if (
            creation.receiver !== deployment.receiver ||
            e[2] !== creation.datasetHash ||
            e[3] !== creation.termsHash ||
            e[4].toString() !== creation.expiry
          )
            throw Error('Creation event differs');
        }
        if (i === 1 && call.args[1] !== creation.termsHash) throw Error('Acceptance terms differ');
        const previous = records.at(-1);
        if (
          previous &&
          (receipt.blockNumber < previous.blockNumber ||
            (receipt.blockNumber === previous.blockNumber &&
              receipt.index <= previous.transactionIndex))
        ) {
          throw Error('Lifecycle order differs');
        }
        records.push({
          method,
          event,
          txHash,
          actor,
          executionPath: execution.path,
          transactionDestination: tx.to,
          blockNumber: receipt.blockNumber,
          blockHash: receipt.blockHash,
          transactionIndex: receipt.index,
          blockTimestamp: block.timestamp,
          gasUsed: receipt.gasUsed.toString(),
          effectiveGasPriceWei: receipt.gasPrice.toString(),
          feeWei: (receipt.gasUsed * receipt.gasPrice).toString(),
          explorer: `https://sepolia.etherscan.io/tx/${txHash}`,
        });
      }
      const state = await readAgreement(registry, id, deployment.blockNumber);
      if (
        state.receiver !== creation.receiver ||
        state.datasetHash !== creation.datasetHash ||
        state.termsHash !== creation.termsHash ||
        state.expiry !== creation.expiry ||
        !state.accepted ||
        !state.revoked
      ) {
        throw Error('Recorded agreement state differs');
      }
      console.log(
        JSON.stringify(
          {
            ...deployment,
            agreementId: id,
            creation,
            state,
            records,
            observedAt: new Date().toISOString(),
            note: 'RPC observations; independently inspect Etherscan. No evidence of actual reading or legal consent.',
          },
          null,
          2
        )
      );
    }
  }
} catch {
  // Avoid printing RPC URLs, provider error objects or any secret-bearing environment variable.
  console.error(
    'Sepolia evidence command failed. Check arguments, chain, receipt, registry and RPC connectivity privately.'
  );
  console.error(usage);
  process.exitCode = 1;
} finally {
  provider?.destroy();
}
