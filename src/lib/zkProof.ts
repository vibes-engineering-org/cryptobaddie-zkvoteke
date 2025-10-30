// ZK proof utilities - in production, would use actual snarkjs
// For demo purposes, we simulate the ZK proof generation

// For demo purposes, we'll simulate ZK proof generation
// In production, you'd compile the circuit and generate actual proofs
export interface ZKProofInputs {
  idHash: string;
  age: number;
  minAge: number;
}

export interface ZKProof {
  proof: any;
  publicSignals: string[];
  valid: boolean;
  commitment: string;
}

// Simulate ZK proof generation for the demo
export async function generateZKProof(inputs: ZKProofInputs): Promise<ZKProof> {
  // Simulate proof generation delay
  await new Promise(resolve => setTimeout(resolve, 2000));

  // Simple validation for demo
  const isValid = inputs.age >= inputs.minAge;

  // Generate a mock commitment (hash of idHash)
  const commitment = await hashString(inputs.idHash);

  // Mock proof structure (in production this would be from snarkjs)
  const mockProof = {
    pi_a: ["0x1", "0x2", "0x3"],
    pi_b: [["0x4", "0x5"], ["0x6", "0x7"]],
    pi_c: ["0x8", "0x9", "0xa"],
    protocol: "groth16",
    curve: "bn128"
  };

  return {
    proof: mockProof,
    publicSignals: [isValid ? "1" : "0", commitment],
    valid: isValid,
    commitment
  };
}

// Helper function to hash a string
async function hashString(input: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return '0x' + hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// Parse ID hash and age from user input
export function parseIdInput(input: string): { idHash: string; age: number } | null {
  const parts = input.split('-');
  if (parts.length !== 2) return null;

  const idHash = parts[0].trim();
  const age = parseInt(parts[1].trim());

  if (!idHash || isNaN(age) || age < 0 || age > 150) return null;

  return { idHash, age };
}