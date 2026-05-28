import fs from "node:fs/promises";
import { network } from "hardhat";

const { ethers } = await network.connect();

async function main() {
  const [deployer] = await ethers.getSigners();

  const visitCard = await ethers.deployContract("SoulboundVisitCardERC721", [deployer.address]);
  await visitCard.waitForDeployment();

  const gameCharacters = await ethers.deployContract("GameCharacterCollectionERC1155", [
    deployer.address,
  ]);
  await gameCharacters.waitForDeployment();

  const deployment = {
    network: "localhost",
    deployer: deployer.address,
    visitCard: await visitCard.getAddress(),
    gameCharacters: await gameCharacters.getAddress(),
    visitCardDeploymentTx: visitCard.deploymentTransaction()?.hash ?? null,
    gameCharactersDeploymentTx: gameCharacters.deploymentTransaction()?.hash ?? null,
  };

  await fs.mkdir("deployments", { recursive: true });
  await fs.writeFile("deployments/localhost.json", `${JSON.stringify(deployment, null, 2)}\n`);

  console.log("SoulboundVisitCardERC721:", deployment.visitCard);
  console.log("GameCharacterCollectionERC1155:", deployment.gameCharacters);
  console.log("Deployer/admin:", deployer.address);
  console.log("Visit card deployment tx:", deployment.visitCardDeploymentTx);
  console.log("Game characters deployment tx:", deployment.gameCharactersDeploymentTx);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
