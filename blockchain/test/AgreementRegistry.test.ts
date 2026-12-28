import { expect } from 'chai';
import { describe, it } from 'mocha';
import { network } from 'hardhat';

// Each test uses an isolated simulated network, not the MetaMask wallets.
async function setup() {
  const { ethers } = await network.create();
  const [sender, receiver, outsider] = await ethers.getSigners();
  // Dynamic contract typing also supports Hardhat without generated TypeChain types.
  const registry: any = await ethers.deployContract('AgreementRegistry', [
    sender.address,
    receiver.address,
  ]);
  await registry.waitForDeployment();

  const id = ethers.id('synthetic-application-1');
  const datasetHash = ethers.sha256(ethers.toUtf8Bytes('synthetic CSV'));
  const termsHash = ethers.sha256(ethers.toUtf8Bytes('synthetic terms'));
  const expiry = (await ethers.provider.getBlock('latest'))!.timestamp + 3600;
  const create = async () => {
    await (
      await registry.createAgreement(id, receiver.address, datasetHash, termsHash, expiry)
    ).wait();
  };
  const accept = async () => {
    await (await registry.connect(receiver).acceptAgreement(id, termsHash)).wait();
  };
  return {
    ethers,
    sender,
    receiver,
    outsider,
    registry,
    id,
    datasetHash,
    termsHash,
    expiry,
    create,
    accept,
  };
}

describe('PBI-04 AgreementRegistry', () => {
  it('rejects zero or identical role addresses', async () => {
    const { ethers, sender, receiver, registry } = await setup();
    const factory = await ethers.getContractFactory('AgreementRegistry');
    await expect(
      factory.deploy(ethers.ZeroAddress, receiver.address)
    ).to.be.revertedWithCustomError(registry, 'InvalidWallets');
    await expect(factory.deploy(sender.address, ethers.ZeroAddress)).to.be.revertedWithCustomError(
      registry,
      'InvalidWallets'
    );
    await expect(factory.deploy(sender.address, sender.address)).to.be.revertedWithCustomError(
      registry,
      'InvalidWallets'
    );
    expect(await registry.sender()).to.equal(sender.address);
    expect(await registry.receiver()).to.equal(receiver.address);
  });

  it('A02: rejects agreement creation by non-sender wallets', async () => {
    const { registry, receiver, outsider, id, datasetHash, termsHash, expiry } = await setup();
    for (const wallet of [receiver, outsider]) {
      await expect(
        registry
          .connect(wallet)
          .createAgreement(id, receiver.address, datasetHash, termsHash, expiry)
      ).to.be.revertedWithCustomError(registry, 'Unauthorised');
    }
    expect(await registry.isAccessActive(id)).to.equal(false);
  });

  it('rejects invalid identifiers, fingerprints, receivers and expiry', async () => {
    const { ethers, registry, receiver, outsider, id, datasetHash, termsHash, expiry } =
      await setup();
    const timestamp = (await ethers.provider.getBlock('latest'))!.timestamp;
    for (const args of [
      [ethers.ZeroHash, receiver.address, datasetHash, termsHash, expiry],
      [id, ethers.ZeroAddress, datasetHash, termsHash, expiry],
      [id, outsider.address, datasetHash, termsHash, expiry],
      [id, receiver.address, ethers.ZeroHash, termsHash, expiry],
      [id, receiver.address, datasetHash, ethers.ZeroHash, expiry],
      [id, receiver.address, datasetHash, termsHash, timestamp],
      [id, receiver.address, datasetHash, termsHash, 0],
    ]) {
      await expect(registry.createAgreement(...args)).to.be.revertedWithCustomError(
        registry,
        'InvalidParameters'
      );
    }
  });

  it('creates an exact agreement record, emits an event and rejects duplicates', async () => {
    const { registry, receiver, id, datasetHash, termsHash, expiry } = await setup();
    await expect(registry.createAgreement(id, receiver.address, datasetHash, termsHash, expiry))
      .to.emit(registry, 'AgreementCreated')
      .withArgs(id, receiver.address, datasetHash, termsHash, expiry);
    const agreement = await registry.getAgreement(id);
    expect(agreement.receiver).to.equal(receiver.address);
    expect(agreement.datasetHash).to.equal(datasetHash);
    expect(agreement.termsHash).to.equal(termsHash);
    expect(agreement.expiry).to.equal(BigInt(expiry));
    expect(agreement.accepted).to.equal(false);
    expect(agreement.revoked).to.equal(false);
    expect(await registry.isAccessActive(id)).to.equal(false);
    await expect(
      registry.createAgreement(id, receiver.address, datasetHash, termsHash, expiry)
    ).to.be.revertedWithCustomError(registry, 'AgreementAlreadyExists');
  });

  it('rejects operations on an unknown agreement', async () => {
    const { registry, receiver, id, termsHash } = await setup();
    await expect(registry.getAgreement(id)).to.be.revertedWithCustomError(
      registry,
      'AgreementNotFound'
    );
    await expect(
      registry.connect(receiver).acceptAgreement(id, termsHash)
    ).to.be.revertedWithCustomError(registry, 'AgreementNotFound');
    await expect(registry.revokeAgreement(id)).to.be.revertedWithCustomError(
      registry,
      'AgreementNotFound'
    );
    expect(await registry.isAccessActive(id)).to.equal(false);
  });

  it('rejects acceptance by sender or outsider', async () => {
    const { registry, sender, outsider, id, termsHash, create } = await setup();
    await create();
    for (const wallet of [sender, outsider]) {
      await expect(
        registry.connect(wallet).acceptAgreement(id, termsHash)
      ).to.be.revertedWithCustomError(registry, 'Unauthorised');
    }
    expect(await registry.isAccessActive(id)).to.equal(false);
  });

  it('A11: rejects a mismatched terms fingerprint', async () => {
    const { ethers, registry, receiver, id, create } = await setup();
    await create();
    await expect(
      registry
        .connect(receiver)
        .acceptAgreement(id, ethers.sha256(ethers.toUtf8Bytes('modified terms')))
    ).to.be.revertedWithCustomError(registry, 'TermsMismatch');
    expect((await registry.getAgreement(id)).accepted).to.equal(false);
  });

  it('accepts matching terms, emits an event and rejects repeated acceptance', async () => {
    const { registry, receiver, id, termsHash, create } = await setup();
    await create();
    await expect(registry.connect(receiver).acceptAgreement(id, termsHash))
      .to.emit(registry, 'AgreementAccepted')
      .withArgs(id, receiver.address);
    expect((await registry.getAgreement(id)).accepted).to.equal(true);
    expect(await registry.isAccessActive(id)).to.equal(true);
    await expect(
      registry.connect(receiver).acceptAgreement(id, termsHash)
    ).to.be.revertedWithCustomError(registry, 'InvalidAgreementState');
  });

  it('A21: restricts revocation to the sender and terminates on-chain access', async () => {
    const { registry, sender, receiver, outsider, id, termsHash, create, accept } = await setup();
    await create();
    await accept();
    for (const wallet of [receiver, outsider]) {
      await expect(registry.connect(wallet).revokeAgreement(id)).to.be.revertedWithCustomError(
        registry,
        'Unauthorised'
      );
    }
    await expect(registry.revokeAgreement(id))
      .to.emit(registry, 'AgreementRevoked')
      .withArgs(id, sender.address);
    const agreement = await registry.getAgreement(id);
    expect(agreement.accepted).to.equal(true);
    expect(agreement.revoked).to.equal(true);
    expect(agreement.termsHash).to.equal(termsHash);
    expect(await registry.isAccessActive(id)).to.equal(false);
    await expect(registry.revokeAgreement(id)).to.be.revertedWithCustomError(
      registry,
      'InvalidAgreementState'
    );
  });

  it('A21: prevents acceptance after pre-acceptance revocation', async () => {
    const { registry, receiver, id, termsHash, create } = await setup();
    await create();
    await (await registry.revokeAgreement(id)).wait();
    await expect(
      registry.connect(receiver).acceptAgreement(id, termsHash)
    ).to.be.revertedWithCustomError(registry, 'InvalidAgreementState');
    expect(await registry.isAccessActive(id)).to.equal(false);
  });

  it('A20: prevents acceptance at the expiry boundary', async () => {
    const { ethers, registry, receiver, id, termsHash, expiry, create } = await setup();
    await create();
    await ethers.provider.send('evm_setNextBlockTimestamp', [expiry]);
    await ethers.provider.send('evm_mine', []);
    await expect(
      registry.connect(receiver).acceptAgreement(id, termsHash)
    ).to.be.revertedWithCustomError(registry, 'InvalidAgreementState');
    expect(await registry.isAccessActive(id)).to.equal(false);
  });

  it('A20: accepted agreement becomes inactive exactly at expiry', async () => {
    const { ethers, registry, id, expiry, create, accept } = await setup();
    await create();
    await accept();
    await ethers.provider.send('evm_setNextBlockTimestamp', [expiry - 1]);
    await ethers.provider.send('evm_mine', []);
    expect(await registry.isAccessActive(id)).to.equal(true);
    await ethers.provider.send('evm_setNextBlockTimestamp', [expiry]);
    await ethers.provider.send('evm_mine', []);
    expect(await registry.isAccessActive(id)).to.equal(false);
    expect((await registry.getAgreement(id)).accepted).to.equal(true);
  });
});
