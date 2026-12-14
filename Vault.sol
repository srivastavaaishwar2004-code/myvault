// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

/// Educational local-chain escrow. Never use with real funds.
contract Vault {
    enum Stage { Open, Assigned, Review, Paid, Cancelled }
    struct Job {
        address client;
        address worker;
        uint reward;
        Stage stage;
        bytes32 brief;
        bytes32 result;
    }
    Job[] public jobs;
    event Update(uint indexed id, Stage stage, address actor);

    function fund(bytes32[] calldata briefs) external payable {
        uint n = briefs.length;
        require(n > 0 && n <= 12 && msg.value > 0 && msg.value % n == 0);
        for (uint i; i < n; ++i) {
            jobs.push(Job(msg.sender, address(0), msg.value / n, Stage.Open, briefs[i], 0));
            emit Update(jobs.length - 1, Stage.Open, msg.sender);
        }
    }

    function claim(uint id) external {
        Job storage j = jobs[id];
        require(j.stage == Stage.Open && msg.sender != j.client);
        j.worker = msg.sender;
        j.stage = Stage.Assigned;
        emit Update(id, j.stage, msg.sender);
    }

    function submit(uint id, bytes32 digest) external {
        Job storage j = jobs[id];
        require(j.worker == msg.sender && j.stage == Stage.Assigned && digest != 0);
        j.result = digest;
        j.stage = Stage.Review;
        emit Update(id, j.stage, msg.sender);
    }

    function revise(uint id) external {
        Job storage j = jobs[id];
        require(j.client == msg.sender && j.stage == Stage.Review);
        j.stage = Stage.Assigned;
        emit Update(id, j.stage, msg.sender);
    }

    function settle(uint id, bool approve) external {
        Job storage j = jobs[id];
        require(j.client == msg.sender);
        require(j.stage == (approve ? Stage.Review : Stage.Open));
        j.stage = approve ? Stage.Paid : Stage.Cancelled;
        emit Update(id, j.stage, msg.sender);
        (bool ok,) = (approve ? j.worker : j.client).call{value: j.reward}("");
        require(ok);
    }
}
