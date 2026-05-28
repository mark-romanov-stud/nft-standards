import fs from "node:fs/promises";
import { network } from "hardhat";

const { ethers } = await network.connect();

const ETHERSCAN = "https://sepolia.etherscan.io";
const deploymentFile = "deployments/sepolia.json";

async function main() {
  const [admin] = await ethers.getSigners();
  const studentAddress = process.env.STUDENT_ADDRESS ?? process.env.RECIPIENT_ADDRESS ?? admin.address;

  console.log("Admin:", admin.address);
  console.log("Student:", studentAddress);

  console.log("\nDeploying SoulboundVisitCardERC721...");
  const visitCard = await ethers.deployContract("SoulboundVisitCardERC721", [admin.address]);
  console.log("Visit card deploy tx:", `${ETHERSCAN}/tx/${visitCard.deploymentTransaction()?.hash}`);
  await visitCard.waitForDeployment();
  console.log("Visit card deployed:", await visitCard.getAddress());

  console.log("\nDeploying GameCharacterCollectionERC1155...");
  const gameCharacters = await ethers.deployContract("GameCharacterCollectionERC1155", [
    admin.address,
  ]);
  console.log("Game characters deploy tx:", `${ETHERSCAN}/tx/${gameCharacters.deploymentTransaction()?.hash}`);
  await gameCharacters.waitForDeployment();
  console.log("Game characters deployed:", await gameCharacters.getAddress());

  const visitCardMetadataURI = "ipfs://bafyvisitcardmetadata/student-visit-card-1.json";
  console.log("\nMinting soulbound visit card...");
  const visitCardMintTx = await visitCard.mintVisitCard(
    studentAddress,
    1,
    "Mark Romanov",
    "STU-2026-001",
    "Blockchain Engineering",
    "2026",
    visitCardMetadataURI,
  );
  console.log("Visit card mint tx:", `${ETHERSCAN}/tx/${visitCardMintTx.hash}`);
  await visitCardMintTx.wait();

  const characterIds = Array.from({ length: 10 }, (_, index) => BigInt(index + 1));
  const characterAmounts = Array.from({ length: 10 }, () => 1n);
  console.log("\nBatch minting 10 ERC1155 character NFTs...");
  const batchMintTx = await gameCharacters.batchMintCharacters(
    admin.address,
    characterIds,
    characterAmounts,
    "0x",
  );
  console.log("ERC1155 batch mint tx:", `${ETHERSCAN}/tx/${batchMintTx.hash}`);
  await batchMintTx.wait();

  console.log("\nBatch transferring character IDs 1 and 2 to student...");
  const batchTransferTx = await gameCharacters.safeBatchTransferFrom(
    admin.address,
    studentAddress,
    [1, 2],
    [1, 1],
    "0x",
  );
  console.log("ERC1155 batch transfer tx:", `${ETHERSCAN}/tx/${batchTransferTx.hash}`);
  await batchTransferTx.wait();

  const studentBalances = await gameCharacters.balanceOfBatch(
    [studentAddress, studentAddress],
    [1, 2],
  );
  const adminBalances = await gameCharacters.balanceOfBatch(
    characterIds.map(() => admin.address),
    characterIds,
  );

  const demo = {
    network: "sepolia",
    admin: admin.address,
    student: studentAddress,
    visitCard: await visitCard.getAddress(),
    gameCharacters: await gameCharacters.getAddress(),
    visitCardDeploymentTx: visitCard.deploymentTransaction()?.hash ?? null,
    gameCharactersDeploymentTx: gameCharacters.deploymentTransaction()?.hash ?? null,
    visitCardMintTx: visitCardMintTx.hash,
    visitCardTokenId: "1",
    visitCardTokenURI: await visitCard.tokenURI(1),
    visitCardOwner: await visitCard.ownerOf(1),
    characterBatchMintTx: batchMintTx.hash,
    characterBatchTransferTx: batchTransferTx.hash,
    characterIds: characterIds.map((id) => id.toString()),
    characterAmounts: characterAmounts.map((amount) => amount.toString()),
    studentCharacterBalances: studentBalances.map((balance) => balance.toString()),
    adminCharacterBalances: adminBalances.map((balance) => balance.toString()),
    totalGameNFTsMinted: (await gameCharacters.totalMinted()).toString(),
    character1URI: await gameCharacters.uri(1),
    character2URI: await gameCharacters.uri(2),
  };

  await fs.mkdir("deployments", { recursive: true });
  await fs.writeFile(deploymentFile, `${JSON.stringify(demo, null, 2)}\n`);

  console.log("\nAddresses");
  console.log("Soulbound visit card:", demo.visitCard);
  console.log("Game characters:", demo.gameCharacters);
  console.log("Visit card explorer:", `${ETHERSCAN}/address/${demo.visitCard}`);
  console.log("Game characters explorer:", `${ETHERSCAN}/address/${demo.gameCharacters}`);

  console.log("\nTransactions");
  console.log("Visit card deploy:", `${ETHERSCAN}/tx/${demo.visitCardDeploymentTx}`);
  console.log("Game characters deploy:", `${ETHERSCAN}/tx/${demo.gameCharactersDeploymentTx}`);
  console.log("Visit card mint:", `${ETHERSCAN}/tx/${demo.visitCardMintTx}`);
  console.log("ERC1155 batch mint:", `${ETHERSCAN}/tx/${demo.characterBatchMintTx}`);
  console.log("ERC1155 batch transfer:", `${ETHERSCAN}/tx/${demo.characterBatchTransferTx}`);

  console.log("\nValidation");
  console.log("Visit card owner:", demo.visitCardOwner);
  console.log("Visit card tokenURI:", demo.visitCardTokenURI);
  console.log("Student character #1 balance:", demo.studentCharacterBalances[0]);
  console.log("Student character #2 balance:", demo.studentCharacterBalances[1]);
  console.log("Total game NFTs minted:", demo.totalGameNFTsMinted);
  console.log("Character #1 URI:", demo.character1URI);
  console.log("Character #2 URI:", demo.character2URI);
  console.log("\nSaved:", deploymentFile);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
