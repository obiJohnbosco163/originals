import { PublicKey, Connection, SystemProgram, clusterApiUrl } from '@solana/web3.js';
import { Program, AnchorProvider } from '@coral-xyz/anchor';
import { transact } from '@solana-mobile/mobile-wallet-adapter-protocol-web3js';
import idl from './originals_badges.json';

export const PROGRAM_ID = new PublicKey(
  process.env.EXPO_PUBLIC_BADGE_PROGRAM_ID ||
    'rLq244jjwGJpC4gBG9vqnxqk9bqWJGSBPuq8S6Myz4f'
);

const configuredCluster = process.env.EXPO_PUBLIC_SOLANA_CLUSTER || 'devnet';
if (configuredCluster !== 'devnet' && configuredCluster !== 'testnet') {
  throw new Error('EXPO_PUBLIC_SOLANA_CLUSTER must be devnet or testnet.');
}
export const SOLANA_CLUSTER = configuredCluster;
export const RPC_URL =
  process.env.EXPO_PUBLIC_SOLANA_RPC_URL || clusterApiUrl(SOLANA_CLUSTER);

if (idl.address !== PROGRAM_ID.toBase58()) {
  throw new Error('Badge program ID does not match the bundled Anchor IDL.');
}

export function getBadgePda(owner: PublicKey, streakDays: number): [PublicKey, number] {
  const streakBuf = Buffer.alloc(2);
  streakBuf.writeUInt16LE(streakDays, 0);

  return PublicKey.findProgramAddressSync(
    [Buffer.from('badge'), owner.toBuffer(), streakBuf],
    PROGRAM_ID
  );
}

export async function mintStreakBadge(streakDays: number): Promise<{
  signature: string;
  badgePda: string;
  walletAddress: string;
}> {
  const connection = new Connection(RPC_URL, 'confirmed');

  return await transact(async (wallet) => {
    const authResult = await wallet.authorize({
      cluster: SOLANA_CLUSTER,
      identity: {
        name: 'Originals',
        uri: 'https://originals.app',
        icon: 'favicon.ico',
      },
    });

    if (!authResult.accounts[0]) {
      throw new Error('The connected wallet did not return an account.');
    }

    const owner = new PublicKey(
      Buffer.from(authResult.accounts[0].address, 'base64')
    );
    const [badgePda] = getBadgePda(owner, streakDays);

    // Dummy provider strictly for instruction building
    const provider = new AnchorProvider(
      connection,
      { publicKey: owner } as any,
      { commitment: 'confirmed' }
    );
    const program = new Program(idl as any, provider);

    const tx = await program.methods
      .mintBadge(streakDays)
      .accounts({
        badge: badgePda,
        owner,
        systemProgram: SystemProgram.programId,
      })
      .transaction();

    const { blockhash, lastValidBlockHeight } =
      await connection.getLatestBlockhash('confirmed');
    tx.recentBlockhash = blockhash;
    tx.feePayer = owner;

    const simulation = await connection.simulateTransaction(tx, {
      sigVerify: false,
      replaceRecentBlockhash: true,
    });
    if (simulation.value.err) {
      throw new Error(
        `Badge transaction simulation failed: ${JSON.stringify(simulation.value.err)}`
      );
    }

    const [signature] = await wallet.signAndSendTransactions({
      transactions: [tx],
    });

    const confirmation = await connection.confirmTransaction(
      { signature, blockhash, lastValidBlockHeight },
      'confirmed'
    );
    if (confirmation.value.err) {
      throw new Error(
        `Badge transaction failed on-chain: ${JSON.stringify(confirmation.value.err)}`
      );
    }

    return {
      signature,
      badgePda: badgePda.toBase58(),
      walletAddress: owner.toBase58(),
    };
  });
}
