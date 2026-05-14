import { network } from "hardhat";

// 显式连接到我们刚刚配置的 localhost 网络，并获取对应的 ethers 实例
const { ethers } = await network.connect({
  network: "localhost",
});

async function main() {
  console.log("开始部署合约...");

  // 1. 部署 Mock ERC20
  const Token = await ethers.getContractFactory("MockERC20");
  const token = await Token.deploy();
  await token.waitForDeployment();
  const tokenAddress = await token.getAddress();
  console.log(`✅ MockERC20 部署成功，地址: ${tokenAddress}`);

  // 2. 部署 DAO 众筹合约
  const votingDuration = 86400; // 提案持续时间：1天
  const DAO = await ethers.getContractFactory("DAOCrowdfunding");
  const dao = await DAO.deploy(tokenAddress, votingDuration);
  await dao.waitForDeployment();
  const daoAddress = await dao.getAddress();
  console.log(`✅ DAOCrowdfunding 部署成功，地址: ${daoAddress}`);

  console.log("\n🚀 请将以下地址复制到前端的 .env.local 中：");
  console.log(`NEXT_PUBLIC_TOKEN_ADDRESS=${tokenAddress}`);
  console.log(`NEXT_PUBLIC_DAO_ADDRESS=${daoAddress}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});