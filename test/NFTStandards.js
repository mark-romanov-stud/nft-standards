import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.connect();

describe("NFT standards assignment", function () {
  async function deployFixture() {
    const [admin, student, otherStudent, treasury, operator] = await ethers.getSigners();
    const visitCard = await ethers.deployContract("SoulboundVisitCardERC721", [admin.address]);
    const gameCharacters = await ethers.deployContract("GameCharacterCollectionERC1155", [
      admin.address,
    ]);

    return { admin, student, otherStudent, treasury, operator, visitCard, gameCharacters };
  }

  async function mintVisitCard(visitCard, student) {
    return visitCard.mintVisitCard(
      student.address,
      1,
      "Mark Romanov",
      "STU-2026-001",
      "Blockchain Engineering",
      "2026",
      "ipfs://bafyvisitcardmetadata/student-visit-card-1.json",
    );
  }

  it("lets only the owner mint one soulbound ERC721 visit card per student", async function () {
    const { admin, student, otherStudent, visitCard } = await deployFixture();

    await expect(mintVisitCard(visitCard, student))
      .to.emit(visitCard, "VisitCardMinted")
      .withArgs(student.address, 1n, "ipfs://bafyvisitcardmetadata/student-visit-card-1.json");

    expect(await visitCard.ownerOf(1)).to.equal(student.address);
    expect(await visitCard.balanceOf(student.address)).to.equal(1n);
    expect(await visitCard.totalMinted()).to.equal(1n);
    expect(await visitCard.tokenURI(1)).to.equal(
      "ipfs://bafyvisitcardmetadata/student-visit-card-1.json",
    );

    const card = await visitCard.visitCard(1);
    expect(card.studentName).to.equal("Mark Romanov");
    expect(card.studentId).to.equal("STU-2026-001");
    expect(card.course).to.equal("Blockchain Engineering");
    expect(card.year).to.equal("2026");

    await expect(
      visitCard
        .connect(otherStudent)
        .mintVisitCard(
          otherStudent.address,
          2,
          "Other Student",
          "STU-2026-002",
          "Security",
          "2026",
          "ipfs://bafyvisitcardmetadata/student-visit-card-2.json",
        ),
    )
      .to.be.revertedWithCustomError(visitCard, "OwnableUnauthorizedAccount")
      .withArgs(otherStudent.address);

    await expect(
      visitCard.mintVisitCard(
        student.address,
        2,
        "Mark Romanov",
        "STU-2026-001",
        "Blockchain Engineering",
        "2026",
        "ipfs://bafyvisitcardmetadata/student-visit-card-1-copy.json",
      ),
    )
      .to.be.revertedWithCustomError(visitCard, "StudentAlreadyMinted")
      .withArgs(student.address);

    await expect(
      visitCard.mintVisitCard(
        admin.address,
        1,
        "Admin",
        "STU-2026-000",
        "Admin",
        "2026",
        "ipfs://bafyvisitcardmetadata/admin.json",
      ),
    )
      .to.be.revertedWithCustomError(visitCard, "TokenAlreadyMinted")
      .withArgs(1n);
  });

  it("prevents soulbound ERC721 transfers and approvals", async function () {
    const { student, otherStudent, operator, visitCard } = await deployFixture();
    await mintVisitCard(visitCard, student);

    await expect(
      visitCard.connect(student).transferFrom(student.address, otherStudent.address, 1),
    ).to.be.revertedWithCustomError(visitCard, "SoulboundToken");

    await expect(
      visitCard
        .connect(student)
        ["safeTransferFrom(address,address,uint256)"](student.address, otherStudent.address, 1),
    ).to.be.revertedWithCustomError(visitCard, "SoulboundToken");

    await expect(
      visitCard.connect(student).approve(operator.address, 1),
    ).to.be.revertedWithCustomError(visitCard, "SoulboundApprovalDisabled");

    await expect(
      visitCard.connect(student).setApprovalForAll(operator.address, true),
    ).to.be.revertedWithCustomError(visitCard, "SoulboundApprovalDisabled");

    expect(await visitCard.getApproved(1)).to.equal(ethers.ZeroAddress);
    expect(await visitCard.isApprovedForAll(student.address, operator.address)).to.equal(false);
  });

  it("configures 10 ERC1155 game characters with marketplace metadata URIs", async function () {
    const { gameCharacters } = await deployFixture();

    for (let tokenId = 1; tokenId <= 10; tokenId++) {
      const character = await gameCharacters.character(tokenId);
      expect(character.name).to.not.equal("");
      expect(character.imageURI).to.include("ipfs://");
      expect(character.color).to.not.equal("");
      expect(character.speed).to.be.greaterThan(0n);
      expect(character.strength).to.be.greaterThan(0n);
      expect(character.rarity).to.not.equal("");
      expect(await gameCharacters.uri(tokenId)).to.equal(
        `ipfs://bafycharacterjson/${tokenId}.json`,
      );
    }

    await expect(gameCharacters.uri(11)).to.be.revertedWith("GameCharacters: unknown token id");
  });

  it("batch mints 10 ERC1155 NFTs and batch transfers two to the student wallet", async function () {
    const { student, treasury, gameCharacters } = await deployFixture();
    const ids = Array.from({ length: 10 }, (_, index) => BigInt(index + 1));
    const amounts = Array.from({ length: 10 }, () => 1n);

    await expect(gameCharacters.batchMintCharacters(treasury.address, ids, amounts, "0x"))
      .to.emit(gameCharacters, "TransferBatch")
      .and.to.emit(gameCharacters, "CharacterBatchMinted");

    expect(await gameCharacters.totalMinted()).to.equal(10n);

    for (const id of ids) {
      expect(await gameCharacters.balanceOf(treasury.address, id)).to.equal(1n);
    }

    await gameCharacters
      .connect(treasury)
      .safeBatchTransferFrom(treasury.address, student.address, [1, 2], [1, 1], "0x");

    expect(await gameCharacters.balanceOf(student.address, 1)).to.equal(1n);
    expect(await gameCharacters.balanceOf(student.address, 2)).to.equal(1n);
    expect(await gameCharacters.balanceOf(treasury.address, 1)).to.equal(0n);
    expect(await gameCharacters.balanceOf(treasury.address, 2)).to.equal(0n);
    expect(await gameCharacters.balanceOf(treasury.address, 3)).to.equal(1n);
  });

  it("restricts ERC1155 minting to the owner and validates batch mint input", async function () {
    const { student, treasury, gameCharacters } = await deployFixture();

    await expect(
      gameCharacters.connect(student).mintCharacter(student.address, 1, 1, "0x"),
    )
      .to.be.revertedWithCustomError(gameCharacters, "OwnableUnauthorizedAccount")
      .withArgs(student.address);

    await expect(
      gameCharacters.mintCharacter(treasury.address, 11, 1, "0x"),
    ).to.be.revertedWith("GameCharacters: unknown token id");

    await expect(
      gameCharacters.batchMintCharacters(treasury.address, [1, 2], [1], "0x"),
    ).to.be.revertedWith("GameCharacters: length mismatch");

    await expect(
      gameCharacters.batchMintCharacters(treasury.address, [1], [0], "0x"),
    ).to.be.revertedWith("GameCharacters: amount is zero");
  });
});
