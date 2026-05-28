import fs from "node:fs/promises";
import { network } from "hardhat";

const { ethers } = await network.connect();

async function main() {
  const [admin, student, treasury] = await ethers.getSigners();

  const visitCard = await ethers.deployContract("SoulboundVisitCardERC721", [admin.address]);
  await visitCard.waitForDeployment();

  const gameCharacters = await ethers.deployContract("GameCharacterCollectionERC1155", [
    admin.address,
  ]);
  await gameCharacters.waitForDeployment();

  const visitCardMetadataURI = "ipfs://bafyvisitcardmetadata/student-visit-card-1.json";
  const visitCardMintTx = await visitCard.mintVisitCard(
    student.address,
    1,
    "Mark Romanov",
    "STU-2026-001",
    "Blockchain Engineering",
    "2026",
    visitCardMetadataURI,
  );
  await visitCardMintTx.wait();

  const characterIds = Array.from({ length: 10 }, (_, index) => BigInt(index + 1));
  const characterAmounts = Array.from({ length: 10 }, () => 1n);
  const batchMintTx = await gameCharacters.batchMintCharacters(
    treasury.address,
    characterIds,
    characterAmounts,
    "0x",
  );
  await batchMintTx.wait();

  const batchTransferTx = await gameCharacters
    .connect(treasury)
    .safeBatchTransferFrom(treasury.address, student.address, [1, 2], [1, 1], "0x");
  await batchTransferTx.wait();

  const studentBalances = await gameCharacters.balanceOfBatch(
    [student.address, student.address],
    [1, 2],
  );
  const treasuryBalances = await gameCharacters.balanceOfBatch(
    characterIds.map(() => treasury.address),
    characterIds,
  );

  const demo = {
    network: "localhost",
    admin: admin.address,
    student: student.address,
    treasury: treasury.address,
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
    treasuryCharacterBalances: treasuryBalances.map((balance) => balance.toString()),
    totalGameNFTsMinted: (await gameCharacters.totalMinted()).toString(),
    character1URI: await gameCharacters.uri(1),
    character2URI: await gameCharacters.uri(2),
  };

  await fs.mkdir("deployments", { recursive: true });
  await fs.writeFile("deployments/local-demo.json", `${JSON.stringify(demo, null, 2)}\n`);

  console.log("Soulbound visit card:", demo.visitCard);
  console.log("Game characters:", demo.gameCharacters);
  console.log("Student wallet:", student.address);
  console.log("Visit card mint tx:", visitCardMintTx.hash);
  console.log("Visit card owner:", demo.visitCardOwner);
  console.log("Visit card tokenURI:", demo.visitCardTokenURI);
  console.log("ERC1155 batch mint tx:", batchMintTx.hash);
  console.log("ERC1155 batch transfer tx:", batchTransferTx.hash);
  console.log("Student character #1 balance:", demo.studentCharacterBalances[0]);
  console.log("Student character #2 balance:", demo.studentCharacterBalances[1]);
  console.log("Total game NFTs minted:", demo.totalGameNFTsMinted);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
