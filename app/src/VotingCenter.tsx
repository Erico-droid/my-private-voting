import { useState } from "react";
import { Fr } from "@aztec/aztec.js";

type VotingCenterProps = {
  addCandidate: (name: string) => void;
  endVote: () => void;
  getFullTally: () => Promise<{ candidate: string; votes: number }[]>;
};

export default function VotingCenter({addCandidate, endVote, getFullTally}: VotingCenterProps) {
  const [candidates, setCandidates] = useState<{ [key: string]: number }>({});
  const [newCandidate, setNewCandidate] = useState("");
  const [selectedCandidate, setSelectedCandidate] = useState("");

  const handleAddCandidate = async () => {
    if (!newCandidate.trim()) {
      alert("Enter a candidate name!");
      return;
    }
    if (candidates[newCandidate]) {
      alert("Candidate already exists!");
      return;
    }
    
    addCandidate(newCandidate);
  };

  const handleVote = () => {
    if (!selectedCandidate) {
      alert("Select a candidate first!");
      return;
    }
    setCandidates({
      ...candidates,
      [selectedCandidate]: candidates[selectedCandidate] + 1,
    });
  };

  return (
    <div className="voting-container">
      {/* LEFT: Add Candidate */}
      <div className="voting-column">
        <h2 className="heading">🧑 Add Candidate</h2>
        <input
          type="text"
          placeholder="Candidate name..."
          className="input"
          value={newCandidate}
          onChange={(e) => setNewCandidate(e.target.value)}
        />
        <button className="button" onClick={handleAddCandidate}>
          Add
        </button>
      </div>

      {/* CENTER: Vote */}
      <div className="voting-column">
        <h2 className="heading">🗳️ Vote</h2>
        <select
          title="candidate-select"
          className="select"
          value={selectedCandidate}
          onChange={(e) => setSelectedCandidate(e.target.value)}
        >
          <option value="">Select candidate</option>
          {Object.keys(candidates).map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
        <button className="button" onClick={handleVote}>
          Cast Vote
        </button>
      </div>

      {/* RIGHT: Tally */}
      <div className="voting-column">
        <h2 className="heading">📊 Tally Center</h2>
        <ul className="list">
          {Object.keys(candidates).length === 0 ? (
            <li className="list-item">No candidates yet</li>
          ) : (
            Object.entries(candidates).map(([name, votes]) => (
              <li key={name} className="list-item">
                <span>{name}</span>
                <span>
                  <strong>{votes}</strong>
                </span>
              </li>
            ))
          )}
        </ul>
        <a onClick={getFullTally} style={{margin: '30px 0px'}}>Get Tallies</a>
        <button className="button" onClick={endVote}>
          End Vote
        </button>
      </div>
    </div>
  );
}
