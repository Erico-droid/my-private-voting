import { useState, useEffect } from 'react'
import {AztecAddress, createPXEClient, waitForPXE, AccountWalletWithSecretKey} from '@aztec/aztec.js';
import { PrivateVotingContract } from '../artifacts/PrivateVoting';
import { getDeployedTestAccountsWallets } from '@aztec/accounts/testing';
import { Fr } from '@aztec/aztec.js';
import './Spinner.css'
import './App.css'
import DeployContract from './DeployContract';
import VotingCenter from './VotingCenter';


function App() {
  const [isDeploying, setIsDeploying] = useState<boolean>(false);
  const [pollName, setPollName] = useState<string>('');
  const [status, setStatus] = useState<string>('');
  const [contract, setContract] = useState<PrivateVotingContract | null>(null);
  const [wallets, setWallets] = useState<AccountWalletWithSecretKey[]>([]);
  const [activeWallet, setActiveWallet] = useState<AccountWalletWithSecretKey | null>(null);
  const [isActivePoll, setIsActivePoll] = useState<boolean>(false)

  const connectToNetwork = async () => {
      const pxe = createPXEClient('http://localhost:8080');
      await waitForPXE(pxe);
      return pxe
  }

  const getWallets = async () => {
      const pxe = await connectToNetwork();
      
      const wallets = await getDeployedTestAccountsWallets(pxe);
      
      const _ls = localStorage.getItem('deployedContract');
      if (_ls) {
        const savedAddress = AztecAddress.fromString(_ls);
        if (savedAddress) {
          // Load contract from saved address
          const contractInstance = await PrivateVotingContract.at(savedAddress, wallets[0]);
          setContract(contractInstance);
        }
      }
      
      setWallets(wallets);
      setActiveWallet(wallets[0]);
      setStatus(`Using wallet: ${wallets[0].getAddress().toString().slice(0, 16)}`);
  }

  const checkIfAddressEqActivePoll = async () => {
  if (!activeWallet) {
    console.warn("No active wallet found — cannot check poll status.");
    return;
  }

  try {

    const userAddress = activeWallet.getAddress();
    const result = await contract?.methods.is_poll_active(userAddress)?.simulate({from: userAddress});
    const active = Boolean(result?.toBoolean ? result.toBoolean() : result);
    setIsActivePoll(active);

  } catch (err) {
    console.error("Error checking poll status:", err);
  }
};


  useEffect(() => {
    checkIfAddressEqActivePoll()
  }, [activeWallet])

  useEffect(() => {
    getWallets()
  }, [])

  const handleDeploy = async () => {
    if (!pollName.trim()) {
      alert("Please enter a poll name before deploying.");
      return;
    }

    setIsDeploying(true);
    try {
      
      setStatus(`Deploying private voting contract with poll: ${pollName}`);
      await new Promise((res) => setTimeout(res, 2000)); // simulate delay

      if (activeWallet) {  
        setStatus('Deploying contract');
        const pollNameField = new Fr(Buffer.from(pollName));
        const receipt = await PrivateVotingContract
          .deploy(activeWallet, activeWallet.getAddress(), pollNameField)
          .send({ from: activeWallet.getAddress() })
          .wait();
        const contract = receipt.contract;
        localStorage.setItem('deployedContract', contract.address.toString());
        setContract(contract);

        alert(`✅ Contract for "${pollName}" deployed successfully!`);}
    
    } catch (err) {
    
      console.error(err);
      alert("❌ Failed to deploy contract");
    
    } finally {
      setIsDeploying(false);
    }
  };

    const handleWalletChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
      const targetAddress = e.target.value;

      // Find the wallet whose address matches the selected one
      const selectedWallet = wallets.find(
        (wallet) => wallet.getAddress().toString() === targetAddress
      );

      if (selectedWallet) {
        setActiveWallet(selectedWallet);

        const stored = localStorage.getItem('deployedContract');
        if (stored) {
          try {
            const savedAddress = AztecAddress.fromString(stored);
            const contractInstance = await PrivateVotingContract.at(savedAddress, selectedWallet);
            setContract(contractInstance);
            console.log(`✅ Loaded existing contract at ${savedAddress.toString()}`);
          } catch (err) {
            console.error("❌ Failed to load saved contract:", err);
          }
        }
      } else {
        console.warn("⚠️ No wallet found with that address.");
      }
  };


  const handleAddCandidate = (name: string) => {
    const nameField = new Fr(Buffer.from(name));
    if (activeWallet?.getAddress()){
      contract?.methods.add_candidate(nameField).simulate({from: activeWallet?.getAddress()})
      .then(response => console.log(response))
    }
  } 

  const endVote = async () => {
      try {
        if (!contract || !activeWallet) {
          alert("❌ Contract or wallet not connected.");
          return;
        }

        setStatus("Ending vote...");

        // Call the smart contract method
        const tx = await contract.methods.end_vote().send({ from: activeWallet.getAddress() });
        await tx.wait(); // wait for confirmation

        // ✅ Remove stored contract address from local storage
        localStorage.removeItem("deployedContract");

        setStatus("✅ Vote ended successfully!");
        setIsActivePoll(false);

      } catch (err: any) {
        console.error("❌ Error ending vote:", err);
        setStatus("❌ Failed to end vote — see console for details.");
      }
  };

  const getFullTally = async (): Promise<{ candidate: string; votes: number }[]> => {
  try {
    if (!contract) throw new Error("Contract instance is not initialized.");

    setStatus("📊 Fetching full tally...");

    if (activeWallet?.getAddress()) {
      const result = await contract.methods
        .get_full_tally()
        .simulate({ from: activeWallet.getAddress() });

      const [candidateFields, voteFields] = result as [any[], any[]];

      const tallyData = candidateFields
        .map((cand, idx) => {
          const candidateStr =
            typeof cand === "object" && cand.toString ? cand.toString() : String(cand);
          const voteVal =
            typeof voteFields[idx] === "object" && voteFields[idx]?.toBigInt
              ? Number(voteFields[idx].toBigInt())
              : Number(voteFields[idx] ?? 0);

          return { candidate: candidateStr, votes: voteVal };
        })
        .filter(
          (entry) =>
            entry.candidate !== "0" &&
            entry.candidate !== "0x0" &&
            entry.candidate !== "undefined"
        );

        console.log(tallyData)

      setStatus(`Tally fetched successfully.`);
      return tallyData;
    }

    return [];
  } catch (error) {
    console.error("❌ Error fetching full tally:", error);
    return [];
  }
};


  return (
    <div className="min-h-screen bg-[#0d1117] text-gray-200 flex flex-col">
      {/* Navbar */}
      <nav className="w-full bg-[#161b22] px-6 py-4 flex items-center justify-between shadow-md">
        <h2 className="text-xl font-bold text-white">🗳️ Private Voting dApp</h2>
        <select title="wallets-select"  value={activeWallet?.getAddress()?.toString()} onChange={handleWalletChange} className="px-4 py-2 rounded-lg bg-[#161b22] text-white border border-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-600 w-64 wallets-select">
          {wallets.map((wallet) => <option value={wallet.getAddress().toString()}>{wallet?.getAddress()?.toString()}</option>)}
        </select>
      </nav>

      {!isActivePoll ? <DeployContract pollName={pollName} setPollName={setPollName} isDeploying={isDeploying} handleDeploy={handleDeploy} />
      : <VotingCenter addCandidate={handleAddCandidate} endVote={endVote} getFullTally={getFullTally}/> }

      {/* Footer */}
      {isDeploying && 
      (<footer className="text-left py-4 text-gray-500 text-sm " >
        <div className="neo-spinner">
          <div className="shimmer" />
        </div>
        <span>{status} ...</span>
      </footer>)}
    </div>
  );
}

export default App;
