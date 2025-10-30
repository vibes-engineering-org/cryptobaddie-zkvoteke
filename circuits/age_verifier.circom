pragma circom 2.0.0;

include "circomlib/circuits/comparators.circom";
include "circomlib/circuits/poseidon.circom";

template AgeVerifier() {
    signal private input idHash;
    signal private input age;
    signal input minAge;
    signal output valid;
    signal output commitment;

    // Verify age is at least minAge (18)
    component gte = GreaterEqualThan(8);
    gte.in[0] <== age;
    gte.in[1] <== minAge;

    // Create commitment from idHash (proves identity without revealing it)
    component hasher = Poseidon(1);
    hasher.inputs[0] <== idHash;
    commitment <== hasher.out;

    // Output 1 if age >= minAge, 0 otherwise
    valid <== gte.out;
}

component main = AgeVerifier();