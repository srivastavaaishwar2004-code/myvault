# MicroTaskVault

A local marketplace for small, individually funded tasks. Try all four demo accounts in one browser and watch the contract balance change as work is approved.

## Run locally

Use Node.js 22 or 24 and npm. From the project directory run

```sh
npm install --ignore-scripts
npm test
npm start
```

Open http://127.0.0.1:4317. No wallet, external RPC endpoint or API key is needed. Ganache may log a native module warning and use its JavaScript fallback.

## Three-minute walkthrough

1. As **Client**, fund the three sample tasks at 3 test mETH each. The contract holds 9 mETH.
2. Select **Mira**, claim the image task and enter a short result such as “Two cars and one bicycle”.
3. Return to **Client** and request a revision. Switch to Mira and submit a corrected result.
4. Approve the revised result as Client. The balance drops to 6 mETH. Cancel the remaining open tasks to refund the rest.
5. Expand **Transaction history** to inspect block numbers and hashes.

## Design

| Component | Responsibility |
| --- | --- |
| index.html | Responsive task board, role switcher and transaction log |
| server.mjs | Loopback-only Node HTTP API with serialized writes |
| matching.mjs | Split newline or semicolon separated briefs, rank three demo profiles by TF-IDF cosine similarity |
| chain.mjs | Compile Solidity, deploy to Ganache, submit transactions via ethers.js and read contract state |
| Vault.sol | Hold test ETH per task, enforce ownership, store hashes and emit state transitions |
| vault.test.mjs | Exercise ranking, invalid actions, revision, duplicate rejection, exact payout and refund |

Each task follows **Open → Assigned → Review → Paid**. Review can return to Assigned. Only open tasks can be cancelled. The suggested worker is advisory. A score of zero leaves the task without a recommendation. Matching uses exact English tokens, so synonyms and context can be missed.

## Scope and limitations

This is an educational, single-process prototype. All identities are selectable locally. Briefs, submissions and receipts are in memory. Restarting resets both the app and chain. Submission checks cover length and exact duplicates. A human decides quality. The contract lacks timeouts and dispute resolution. A stalled participant can leave test funds locked. Keep the server local and never use real assets or private data.

The prototype focuses on task splitting, matching, human review and Ethereum escrow. It does not implement the paper’s neural quality models, Solana integration or distributed infrastructure. No performance or accuracy results from the paper are claimed.

## Attribution

Independent implementation inspired by *MicroTaskVault: Decentralized Microtask Management with Blockchain & AI*, by Parv Daga, Rashi Dubey, Neeraj Choudhary, Ayush Patel, Samirdhi Jaiswal, Raghuvanshi Nakshatra Kundan and Ram Kumar, VIT Bhopal University. The paper and its experimental results belong to the original authors.
