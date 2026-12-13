// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

/// @title DataPact Agreement Registry
/// @notice Records agreement fingerprints and lifecycle decisions, not dataset contents.
/// @dev On-chain state alone does not establish effective backend permission.
contract AgreementRegistry {
    struct Agreement {
        address receiver;
        bytes32 datasetHash;
        bytes32 termsHash;
        uint256 expiry;
        bool accepted;
        bool revoked;
    }

    address public immutable sender;
    address public immutable receiver;

    mapping(bytes32 => Agreement) private agreements;

    error InvalidWallets();
    error Unauthorised();
    error InvalidParameters();
    error AgreementAlreadyExists();
    error AgreementNotFound();
    error InvalidAgreementState();
    error TermsMismatch();

    event AgreementCreated(
        bytes32 indexed agreementId,
        address indexed receiver,
        bytes32 datasetHash,
        bytes32 termsHash,
        uint256 expiry
    );
    event AgreementAccepted(bytes32 indexed agreementId, address indexed receiver);
    event AgreementRevoked(bytes32 indexed agreementId, address indexed sender);

    constructor(address sender_, address receiver_) {
        if (sender_ == address(0) || receiver_ == address(0) || sender_ == receiver_) {
            revert InvalidWallets();
        }
        sender = sender_;
        receiver = receiver_;
    }

    modifier onlySender() {
        if (msg.sender != sender) revert Unauthorised();
        _;
    }

    /// @notice Creates an agreement for the designated receiver using precomputed SHA-256 fingerprints.
    function createAgreement(
        bytes32 agreementId,
        address receiver_,
        bytes32 datasetHash,
        bytes32 termsHash,
        uint256 expiry
    ) external onlySender {
        if (
            agreementId == bytes32(0) || receiver_ != receiver ||
            datasetHash == bytes32(0) || termsHash == bytes32(0) ||
            expiry <= block.timestamp
        ) revert InvalidParameters();

        if (agreements[agreementId].receiver != address(0)) {
            revert AgreementAlreadyExists();
        }

        agreements[agreementId] = Agreement({
            receiver: receiver_,
            datasetHash: datasetHash,
            termsHash: termsHash,
            expiry: expiry,
            accepted: false,
            revoked: false
        });

        emit AgreementCreated(agreementId, receiver_, datasetHash, termsHash, expiry);
    }

    /// @notice Accepts the recorded terms before expiry, using the designated receiver wallet.
    function acceptAgreement(bytes32 agreementId, bytes32 termsHash) external {
        Agreement storage agreement = agreements[agreementId];
        if (agreement.receiver == address(0)) revert AgreementNotFound();
        if (msg.sender != agreement.receiver) revert Unauthorised();
        if (agreement.accepted || agreement.revoked || block.timestamp >= agreement.expiry) {
            revert InvalidAgreementState();
        }
        if (termsHash != agreement.termsHash) revert TermsMismatch();

        agreement.accepted = true;
        emit AgreementAccepted(agreementId, msg.sender);
    }

    /// @notice Irreversibly revokes a recorded agreement, including one not yet accepted.
    /// @dev Does not delete historical records or previously released data.
    function revokeAgreement(bytes32 agreementId) external onlySender {
        Agreement storage agreement = agreements[agreementId];
        if (agreement.receiver == address(0)) revert AgreementNotFound();
        if (agreement.revoked) revert InvalidAgreementState();

        agreement.revoked = true;
        emit AgreementRevoked(agreementId, msg.sender);
    }

    /// @notice Returns recorded agreement details; reverts for an unknown identifier.
    function getAgreement(bytes32 agreementId) external view returns (Agreement memory) {
        Agreement memory agreement = agreements[agreementId];
        if (agreement.receiver == address(0)) revert AgreementNotFound();
        return agreement;
    }

    /// @notice Reports only the on-chain conditions for access, not effective backend permission.
    function isAccessActive(bytes32 agreementId) external view returns (bool) {
        Agreement storage agreement = agreements[agreementId];
        return agreement.receiver != address(0) && agreement.accepted &&
            !agreement.revoked && block.timestamp < agreement.expiry;
    }
}
