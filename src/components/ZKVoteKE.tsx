"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "~/components/ui/card";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Badge } from "~/components/ui/badge";
import { Loader2, Shield, Vote, Trophy, Share2, CheckCircle } from "lucide-react";
import { useZKVoting, useCandidateVotes } from "~/hooks/useZKVoting";
import { CANDIDATES, type Candidate } from "~/lib/contracts/ZKVoteKE";
import { parseIdInput, type ZKProof } from "~/lib/zkProof";
import { useMiniAppSdk } from "~/hooks/use-miniapp-sdk";
import { useToast } from "~/hooks/use-toast";

type Screen = "landing" | "proof" | "vote" | "success";

export default function ZKVoteKE() {
  const [currentScreen, setCurrentScreen] = useState<Screen>("landing");
  const [idInput, setIdInput] = useState("");
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);
  const [parsedId, setParsedId] = useState<{ idHash: string; age: number } | null>(null);

  const {
    generateProof,
    castVote,
    zkProof,
    isGeneratingProof,
    isWritePending,
    isConfirming,
    isSuccess,
    hash,
    totalVotes
  } = useZKVoting();

  const { sdk } = useMiniAppSdk();
  const { toast } = useToast();

  const handleProveAndVote = async () => {
    const parsed = parseIdInput(idInput);
    if (!parsed) {
      toast({
        title: "Invalid Input",
        description: "Please enter format: IDHASH-AGE (e.g. abc123-25)",
        variant: "destructive"
      });
      return;
    }

    setParsedId(parsed);
    setCurrentScreen("proof");

    try {
      await generateProof(parsed.idHash, parsed.age);
      setCurrentScreen("vote");
    } catch (error) {
      toast({
        title: "Proof Generation Failed",
        description: "Unable to generate ZK proof. Please try again.",
        variant: "destructive"
      });
      setCurrentScreen("landing");
    }
  };

  const handleVote = async (candidate: Candidate) => {
    if (!zkProof) return;

    setSelectedCandidate(candidate);

    try {
      await castVote(candidate, zkProof);
    } catch (error) {
      toast({
        title: "Vote Failed",
        description: "Unable to cast vote. Please try again.",
        variant: "destructive"
      });
    }
  };

  const handleShare = () => {
    if (hash && sdk) {
      const message = `I voted with ZK proof. Kenya 2027 = fair. tx:${hash}`;
      sdk.actions.openUrl(`https://warpcast.com/~/compose?text=${encodeURIComponent(message)}`);
    }
  };

  if (isSuccess) {
    return <SuccessScreen onShare={handleShare} hash={hash} />;
  }

  if (currentScreen === "landing") {
    return (
      <LandingScreen
        idInput={idInput}
        setIdInput={setIdInput}
        onProveAndVote={handleProveAndVote}
        totalVotes={totalVotes}
      />
    );
  }

  if (currentScreen === "proof") {
    return (
      <ProofScreen
        isGenerating={isGeneratingProof}
        zkProof={zkProof}
        age={parsedId?.age || 0}
      />
    );
  }

  if (currentScreen === "vote") {
    return (
      <VoteScreen
        zkProof={zkProof}
        onVote={handleVote}
        isVoting={isWritePending || isConfirming}
        selectedCandidate={selectedCandidate}
      />
    );
  }

  return null;
}

function LandingScreen({
  idInput,
  setIdInput,
  onProveAndVote,
  totalVotes
}: {
  idInput: string;
  setIdInput: (value: string) => void;
  onProveAndVote: () => void;
  totalVotes: number;
}) {
  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader className="text-center space-y-4">
        <div className="flex items-center justify-center space-x-2">
          <div className="w-8 h-6 bg-gradient-to-b from-black via-red-600 to-green-600 rounded-sm"></div>
          <CardTitle className="text-2xl font-bold">ZK Vote KE</CardTitle>
        </div>
        <CardDescription className="text-lg">
          ZK on Scroll: Private Votes, Public Trust. Kenya 2027
        </CardDescription>
        <Badge variant="secondary" className="mx-auto">
          {totalVotes} votes cast
        </Badge>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <label className="text-sm font-medium">
            Enter: IDHASH-AGE (e.g. abc123-25)
          </label>
          <Input
            value={idInput}
            onChange={(e) => setIdInput(e.target.value)}
            placeholder="abc123-25"
            className="text-center"
          />
        </div>
        <Button
          onClick={onProveAndVote}
          className="w-full"
          size="lg"
          disabled={!idInput.trim()}
        >
          <Shield className="mr-2 h-4 w-4" />
          Prove & Vote
        </Button>
      </CardContent>
    </Card>
  );
}

function ProofScreen({
  isGenerating,
  zkProof,
  age
}: {
  isGenerating: boolean;
  zkProof: ZKProof | null;
  age: number;
}) {
  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader className="text-center">
        <CardTitle className="flex items-center justify-center space-x-2">
          <Shield className="h-6 w-6" />
          <span>ZK Proof Generation</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6 text-center">
        {isGenerating ? (
          <div className="space-y-4">
            <Loader2 className="h-12 w-12 animate-spin mx-auto text-primary" />
            <div>
              <p className="font-medium">Generating Zero-Knowledge Proof...</p>
              <p className="text-sm text-muted-foreground">
                Proving you are {age}+ without revealing your identity
              </p>
            </div>
          </div>
        ) : zkProof?.valid ? (
          <div className="space-y-4">
            <CheckCircle className="h-12 w-12 mx-auto text-green-600" />
            <div>
              <p className="font-medium text-green-600">Proof Valid!</p>
              <p className="text-sm text-muted-foreground">
                Age verification successful. Ready to vote.
              </p>
            </div>
            <Badge variant="outline">
              Commitment: {zkProof.commitment.slice(0, 10)}...
            </Badge>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="h-12 w-12 mx-auto bg-red-100 rounded-full flex items-center justify-center">
              <span className="text-red-600 text-2xl">✗</span>
            </div>
            <div>
              <p className="font-medium text-red-600">Proof Invalid</p>
              <p className="text-sm text-muted-foreground">
                Age verification failed. Must be 18+.
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function VoteScreen({
  zkProof,
  onVote,
  isVoting,
  selectedCandidate
}: {
  zkProof: ZKProof | null;
  onVote: (candidate: Candidate) => void;
  isVoting: boolean;
  selectedCandidate: Candidate | null;
}) {
  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader className="text-center">
        <CardTitle className="flex items-center justify-center space-x-2">
          <Vote className="h-6 w-6" />
          <span>Cast Your Vote</span>
        </CardTitle>
        <CardDescription>Kenya 2027 Presidential Election</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {CANDIDATES.map((candidate) => (
          <CandidateCard
            key={candidate.id}
            candidate={candidate}
            onVote={onVote}
            isVoting={isVoting}
            isSelected={selectedCandidate?.id === candidate.id}
          />
        ))}
        <div className="text-center pt-4">
          <Badge variant="outline" className="text-xs">
            Zero-Knowledge Proof Verified
          </Badge>
        </div>
      </CardContent>
    </Card>
  );
}

function CandidateCard({
  candidate,
  onVote,
  isVoting,
  isSelected
}: {
  candidate: Candidate;
  onVote: (candidate: Candidate) => void;
  isVoting: boolean;
  isSelected: boolean;
}) {
  const votes = useCandidateVotes(candidate.id);

  return (
    <Button
      variant="outline"
      className="w-full p-4 h-auto text-left justify-start space-x-4 hover:bg-primary/5"
      onClick={() => onVote(candidate)}
      disabled={isVoting}
    >
      <div className="flex-1">
        <div className="font-semibold">{candidate.name}</div>
        <div className="text-sm text-muted-foreground">{candidate.party}</div>
        <div className="text-xs text-muted-foreground">{votes} votes</div>
      </div>
      {isSelected && isVoting && (
        <Loader2 className="h-4 w-4 animate-spin" />
      )}
    </Button>
  );
}

function SuccessScreen({
  onShare,
  hash
}: {
  onShare: () => void;
  hash: string | undefined;
}) {
  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader className="text-center space-y-4">
        <Trophy className="h-16 w-16 mx-auto text-yellow-500" />
        <CardTitle className="text-2xl">Vote Cast Successfully!</CardTitle>
        <CardDescription>
          Your anonymous vote has been recorded on Scroll Sepolia zkEVM
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6 text-center">
        <div className="p-4 bg-green-50 rounded-lg space-y-2">
          <p className="text-sm font-medium text-green-800">NFT Badge Minted</p>
          <p className="text-xs text-green-600">Kenya 2027 ZK Voter</p>
          {hash && (
            <p className="text-xs text-muted-foreground break-all">
              tx: {hash}
            </p>
          )}
        </div>
        <Button onClick={onShare} className="w-full" size="lg">
          <Share2 className="mr-2 h-4 w-4" />
          Share on Farcaster
        </Button>
      </CardContent>
    </Card>
  );
}