import { expect } from "chai";
import { network } from "hardhat";
import { Signature } from "ethers";

const { ethers } = await network.create();

const VOTING_DURATION = 86400; // 1 天

async function deployDao() {
  const [deployer, alice, bob] = await ethers.getSigners();

  const token = await ethers.deployContract("MockERC20");
  const dao = await ethers.deployContract("DAOCrowdfunding", [
    await token.getAddress(),
    VOTING_DURATION,
  ]);

  // 给 alice / bob 分发测试代币
  await token.transfer(alice.address, ethers.parseUnits("1000", 18));
  await token.transfer(bob.address, ethers.parseUnits("1000", 18));

  return { deployer, alice, bob, token, dao };
}

async function signPermit(
  token: Awaited<ReturnType<typeof ethers.deployContract>>,
  owner: Awaited<ReturnType<typeof ethers.getSigners>>[number],
  spender: string,
  value: bigint,
  deadline: bigint
) {
  const [name, nonce, net] = await Promise.all([
    token.name(),
    token.nonces(owner.address),
    owner.provider.getNetwork(),
  ]);

  const signature = await owner.signTypedData(
    {
      name,
      version: "1",
      chainId: net.chainId,
      verifyingContract: await token.getAddress(),
    },
    {
      Permit: [
        { name: "owner", type: "address" },
        { name: "spender", type: "address" },
        { name: "value", type: "uint256" },
        { name: "nonce", type: "uint256" },
        { name: "deadline", type: "uint256" },
      ],
    },
    { owner: owner.address, spender, value, nonce, deadline }
  );

  return Signature.from(signature);
}

describe("DAOCrowdfunding", function () {
  it("contribute() mints 1:1 non-transferable shares", async function () {
    const { alice, token, dao } = await deployDao();
    const amount = ethers.parseUnits("100", 18);

    await token.connect(alice).approve(await dao.getAddress(), amount);
    await expect(dao.connect(alice).contribute(amount))
      .to.emit(dao, "Contributed")
      .withArgs(alice.address, amount, amount);

    expect(await dao.shares(alice.address)).to.equal(amount);
    expect(await dao.totalShares()).to.equal(amount);

    await expect(dao.connect(alice).transferShares(alice.address, 1n)).to.be.revertedWith(
      "Shares are non-transferable"
    );
  });

  it("contributeWithPermit() contributes via a single EIP-2612 signature, no prior approve", async function () {
    const { alice, token, dao } = await deployDao();
    const daoAddress = await dao.getAddress();
    const amount = ethers.parseUnits("250", 18);
    const deadline = BigInt(Math.floor(Date.now() / 1000) + 3600);

    expect(await token.allowance(alice.address, daoAddress)).to.equal(0n);

    const { v, r, s } = await signPermit(token, alice, daoAddress, amount, deadline);

    await expect(
      dao.connect(alice).contributeWithPermit(amount, deadline, v, r, s)
    )
      .to.emit(dao, "Contributed")
      .withArgs(alice.address, amount, amount);

    expect(await dao.shares(alice.address)).to.equal(amount);
    expect(await token.balanceOf(daoAddress)).to.equal(amount);
  });

  it("rejects contributeWithPermit() with a reused or expired signature", async function () {
    const { alice, token, dao } = await deployDao();
    const daoAddress = await dao.getAddress();
    const amount = ethers.parseUnits("10", 18);
    const deadline = BigInt(Math.floor(Date.now() / 1000) + 3600);

    const { v, r, s } = await signPermit(token, alice, daoAddress, amount, deadline);
    await dao.connect(alice).contributeWithPermit(amount, deadline, v, r, s);

    // nonce 已消费，签名不可重放
    await expect(
      dao.connect(alice).contributeWithPermit(amount, deadline, v, r, s)
    ).to.revert(ethers);
  });

  it("runs the full governance lifecycle: propose, vote, finalize, execute", async function () {
    const { deployer, alice, bob, token, dao } = await deployDao();
    const daoAddress = await dao.getAddress();
    const amount = ethers.parseUnits("500", 18);

    for (const signer of [alice, bob]) {
      await token.connect(signer).approve(daoAddress, amount);
      await dao.connect(signer).contribute(amount);
    }

    const payout = ethers.parseUnits("300", 18);
    const tx = await dao
      .connect(alice)
      .createProposal(deployer.address, payout, "Milestone 1 payout");
    const receipt = await tx.wait();
    const proposalId = 0n;
    void receipt;

    await dao.connect(alice).vote(proposalId, true);
    await dao.connect(bob).vote(proposalId, true);

    await ethers.provider.send("evm_increaseTime", [VOTING_DURATION + 1]);
    await ethers.provider.send("evm_mine");

    await dao.finalizeProposal(proposalId);
    const status = await dao.proposalStatus(proposalId);
    expect(status.passed).to.equal(true);
    expect(status.executable).to.equal(true);

    const balanceBefore = await token.balanceOf(deployer.address);
    await expect(dao.executeProposal(proposalId))
      .to.emit(dao, "ProposalExecuted")
      .withArgs(proposalId, payout);

    expect(await token.balanceOf(deployer.address)).to.equal(balanceBefore + payout);
    expect(await dao.reservedFunds()).to.equal(0n);
  });

  it("blocks rageQuit until the member's highest YES proposal is finalized", async function () {
    const { deployer, alice, bob, token, dao } = await deployDao();
    const daoAddress = await dao.getAddress();
    const amount = ethers.parseUnits("500", 18);

    for (const signer of [alice, bob]) {
      await token.connect(signer).approve(daoAddress, amount);
      await dao.connect(signer).contribute(amount);
    }

    await dao.connect(alice).createProposal(deployer.address, ethers.parseUnits("100", 18), "Proposal 0");
    await dao.connect(alice).vote(0n, true);

    expect(await dao.canRageQuit(alice.address)).to.equal(false);
    await expect(dao.connect(alice).rageQuit(amount)).to.be.revertedWith(
      "Finalize your highest YES proposal first"
    );

    await ethers.provider.send("evm_increaseTime", [VOTING_DURATION + 1]);
    await ethers.provider.send("evm_mine");
    await dao.finalizeProposal(0n);

    expect(await dao.canRageQuit(alice.address)).to.equal(true);
    await expect(dao.connect(alice).rageQuit(amount)).to.emit(dao, "RageQuit");
  });
});
