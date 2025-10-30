import { useState } from "react";
import { useWriteContract, useReadContract, useWaitForTransactionReceipt } from "wagmi";
import { scrollSepolia } from "wagmi/chains";
import { ZK_VOTE_CONTRACT_ADDRESS, ZK_VOTE_ABI, type Candidate } from "~/lib/contracts/ZKVoteKE";
import { generateZKProof, type ZKProof } from "~/lib/zkProof";

export function useZKVoting() {
  const [isGeneratingProof, setIsGeneratingProof] = useState(false);
  const [zkProof, setZkProof] = useState<ZKProof | null>(null);

  const { writeContract, data: hash, error: writeError, isPending: isWritePending } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  // Read total votes
  const { data: totalVotes } = useReadContract({
    address: ZK_VOTE_CONTRACT_ADDRESS,
    abi: ZK_VOTE_ABI,
    functionName: "getTotalVotes",
    chainId: scrollSepolia.id,
  });

  // Generate ZK proof
  const generateProof = async (idHash: string, age: number) => {
    setIsGeneratingProof(true);
    try {
      const proof = await generateZKProof({
        idHash,
        age,
        minAge: 18
      });
      setZkProof(proof);
      return proof;
    } catch (error) {
      console.error("Failed to generate ZK proof:", error);
      throw error;
    } finally {
      setIsGeneratingProof(false);
    }
  };

  // Cast vote with ZK proof
  const castVote = async (candidate: Candidate, zkProof: ZKProof) => {
    if (!zkProof.valid) {
      throw new Error("Invalid ZK proof");
    }

    // Convert proof to contract format
    const pA = [BigInt(zkProof.proof.pi_a[0] || "0"), BigInt(zkProof.proof.pi_a[1] || "0")] as const;
    const pB = [[BigInt(zkProof.proof.pi_b[0]?.[0] || "0"), BigInt(zkProof.proof.pi_b[0]?.[1] || "0")], [BigInt(zkProof.proof.pi_b[1]?.[0] || "0"), BigInt(zkProof.proof.pi_b[1]?.[1] || "0")]] as const;
    const pC = [BigInt(zkProof.proof.pi_c[0] || "0"), BigInt(zkProof.proof.pi_c[1] || "0")] as const;
    const pubSignals = [BigInt(zkProof.publicSignals[0] || "0"), BigInt(zkProof.publicSignals[1] || "0")] as const;

    writeContract({
      address: ZK_VOTE_CONTRACT_ADDRESS,
      abi: ZK_VOTE_ABI,
      functionName: "voteWithZKProof",
      args: [pA, pB, pC, pubSignals, candidate.id],
      chainId: scrollSepolia.id,
    });
  };

  return {
    generateProof,
    castVote,
    zkProof,
    isGeneratingProof,
    isWritePending,
    isConfirming,
    isSuccess,
    hash,
    writeError,
    totalVotes: totalVotes ? Number(totalVotes) : 0,
  };
}

// Hook to read individual candidate votes
export function useCandidateVotes(candidateId: number) {
  const { data: votes } = useReadContract({
    address: ZK_VOTE_CONTRACT_ADDRESS,
    abi: ZK_VOTE_ABI,
    functionName: "getVotes",
    args: [candidateId],
    chainId: scrollSepolia.id,
  });

  return Number(votes || 0);
}