use aztec::macros::aztec;

#[aztec]
contract PrivateVoting {
    use dep::aztec::keys::getters::get_public_keys;
    use dep::aztec::macros::{
        functions::{initializer, internal, private, public, utility},
        storage::storage,
    };
    use dep::aztec::protocol_types::{address::AztecAddress, traits::{Hash, ToField}};
    use dep::aztec::state_vars::{Map, PublicImmutable, PublicMutable};
    
    #[storage]
    struct Storage<Context> {
        poll_name: PublicMutable<Field, Context>,
        admin: PublicMutable<AztecAddress, Context>, // admin can end vote
        tally: Map<Field, PublicMutable<Field, Context>, Context>, // we will store candidate as key and number of votes as value
        vote_ended: PublicMutable<bool, Context>, // vote_ended is boolean
        active_at_block: PublicImmutable<u32, Context>, // when people can start voting
        active_polls: Map<AztecAddress, PublicMutable<bool, Context>, Context>,
        
        // NEW: Track all candidates
        candidates: PublicMutable<[Field; 10], Context>,
        candidate_count: PublicMutable<u32, Context>,
    }

    // Get full tally - returns arrays of candidates and their votes
    #[public]
    fn get_full_tally() -> ([Field; 10], [Field; 10]) {
        let candidates = storage.candidates.read();
        let count = storage.candidate_count.read();
        let mut votes = [0; 10];
        
        for i in 0..10 {
            if i < count {
                votes[i] = storage.tally.at(candidates[i]).read();
            }
        }
        
        (candidates, votes)
    }

    #[public]
    #[initializer]
    fn constructor (admin: AztecAddress, poll_name: Field) {
        let already_active = storage.active_polls.at(admin).read();
        assert(!already_active, "You already have a running poll. Close it first.");

        storage.poll_name.write(poll_name);
        storage.admin.write(admin);
        storage.vote_ended.write(false);
        storage.active_at_block.initialize(context.block_number());
        storage.active_polls.at(admin).write(true);

        storage.candidate_count.write(0);
    }

    #[public]
    fn is_poll_active(address: AztecAddress) -> bool {
        let status = storage.active_polls.at(address).read();
        status
    }

    #[public]
    fn add_candidate(candidate: Field) {
        // 1. Check admin permission
        assert(
            storage.admin.read() == context.msg_sender(), 
            "Only admin can add candidate"
        );
        
        let mut candidates = storage.candidates.read();
        let mut count = storage.candidate_count.read();
        
        assert(count < 10, "Maximum candidates reached");
        
        for i in 0..count {
            assert(candidates[i] != candidate, "Candidate already exists");
        }
        
        candidates[count] = candidate;
        
        storage.tally.at(candidate).write(0);
        
        storage.candidates.write(candidates);
        storage.candidate_count.write(count + 1);
        
    }

    #[private]
    fn cast_vote(candidate: Field) {
        let msg_sender_npk_m_hash = get_public_keys(context.msg_sender()).npk_m.hash();
        let secret = context.request_nsk_app(msg_sender_npk_m_hash);
        let nullifier = std::hash::pedersen_hash([context.msg_sender().to_field(), secret]);
        context.push_nullifier(nullifier);
        PrivateVoting::at(context.this_address()).add_to_tally_public(context.this_address(), candidate).enqueue(&mut context);
    }

    #[public]
    #[internal]
    fn add_to_tally_public(address: AztecAddress, candidate: Field) {
        assert(storage.active_polls.at(address).read() == true, "Vote has ended");
        let new_tally = storage.tally.at(candidate).read() + 1;
        storage.tally.at(candidate).write(new_tally);
    }

    #[public]
    fn end_vote() {
        let admin = storage.admin.read();
        assert(context.msg_sender() == admin, "Only the admin can end the vote");
        storage.vote_ended.write(true);
        storage.active_polls.at(admin).write(false);
    }

    #[utility]
    unconstrained fn get_vote(candidate: Field) -> Field {
        let vote_count = storage.tally.at(candidate).read();
        vote_count
    }
}