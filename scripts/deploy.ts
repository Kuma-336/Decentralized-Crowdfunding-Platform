import { network } from "hardhat";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

// 显式连接到我们刚刚配置的 localhost 网络，并获取对应的 ethers 实例
const { ethers } = await network.connect({
  network: "localhost",
});

const envFilePath = join(dirname(fileURLToPath(import.meta.url)), "..", "frontend", ".env.local");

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

  const envContent = `NEXT_PUBLIC_TOKEN_ADDRESS=${tokenAddress}\nNEXT_PUBLIC_DAO_ADDRESS=${daoAddress}\n`;
  await writeFile(envFilePath, envContent, "utf8");
  console.log(`\n✅ 已自动写入前端环境文件：${envFilePath}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});