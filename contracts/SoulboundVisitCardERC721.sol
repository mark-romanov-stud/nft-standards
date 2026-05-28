// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

contract SoulboundVisitCardERC721 is ERC721, Ownable {
    struct VisitCard {
        string studentName;
        string studentId;
        string course;
        string year;
        string metadataURI;
    }

    error SoulboundToken();
    error SoulboundApprovalDisabled();
    error StudentAlreadyMinted(address student);
    error TokenAlreadyMinted(uint256 tokenId);

    uint256 public totalMinted;

    mapping(uint256 tokenId => VisitCard) private _visitCards;
    mapping(address student => bool) public hasVisitCard;

    event VisitCardMinted(address indexed student, uint256 indexed tokenId, string metadataURI);

    constructor(address initialOwner)
        ERC721("Soulbound Student Visit Card", "SVC")
        Ownable(initialOwner)
    {}

    function mintVisitCard(
        address student,
        uint256 tokenId,
        string calldata studentName,
        string calldata studentId,
        string calldata course,
        string calldata year,
        string calldata metadataURI
    ) external onlyOwner {
        if (hasVisitCard[student]) {
            revert StudentAlreadyMinted(student);
        }
        if (_ownerOf(tokenId) != address(0)) {
            revert TokenAlreadyMinted(tokenId);
        }
        require(student != address(0), "SoulboundVisitCard: student is zero address");
        require(bytes(metadataURI).length > 0, "SoulboundVisitCard: metadata URI required");

        totalMinted += 1;
        hasVisitCard[student] = true;
        _visitCards[tokenId] = VisitCard({
            studentName: studentName,
            studentId: studentId,
            course: course,
            year: year,
            metadataURI: metadataURI
        });

        _safeMint(student, tokenId);

        emit VisitCardMinted(student, tokenId, metadataURI);
    }

    function visitCard(uint256 tokenId) external view returns (VisitCard memory) {
        _requireOwned(tokenId);
        return _visitCards[tokenId];
    }

    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        _requireOwned(tokenId);
        return _visitCards[tokenId].metadataURI;
    }

    function approve(address, uint256) public pure override {
        revert SoulboundApprovalDisabled();
    }

    function setApprovalForAll(address, bool) public pure override {
        revert SoulboundApprovalDisabled();
    }

    function getApproved(uint256 tokenId) public view override returns (address) {
        _requireOwned(tokenId);
        return address(0);
    }

    function isApprovedForAll(address, address) public pure override returns (bool) {
        return false;
    }

    function _update(address to, uint256 tokenId, address auth) internal override returns (address) {
        address from = _ownerOf(tokenId);

        if (from != address(0) && to != address(0)) {
            revert SoulboundToken();
        }

        return super._update(to, tokenId, auth);
    }
}
