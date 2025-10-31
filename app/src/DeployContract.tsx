import React from 'react'

type DeployContractProps = {
  handleDeploy: () => void;
  isDeploying: boolean;
  setPollName: React.Dispatch<React.SetStateAction<string>>;
  pollName: string;
};

export default function DeployContract({handleDeploy, isDeploying, setPollName, pollName}: DeployContractProps) {
  return (
    <main className="flex flex-1 items-center justify-center">
        <div className="text-center">
            <h3 className="text-3xl font-semibold mb-4">Welcome to Private Voting</h3>
            <p className="text-gray-400 max-w-lg mx-auto mb-6">
            Deploy your confidential voting smart contract using Aztec and enable
            privacy-preserving polls for your organization or DAO.
            </p>

            {/* ✅ Poll Name Input */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <input
                type="text"
                value={pollName}
                onChange={(e) => setPollName(e.target.value)}
                placeholder="Enter poll name..."
                className="px-4 py-2 rounded-lg bg-[#161b22] text-white border border-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-600 w-64"
            /><br/>
            <br/>
            <button
                onClick={handleDeploy}
                disabled={isDeploying}
                className={`px-5 py-2 rounded-lg font-medium transition-colors ${
                isDeploying
                    ? 'bg-gray-600 cursor-not-allowed'
                    : 'bg-green-600 hover:bg-green-500'
                }`}
            >
                {isDeploying ? 'Deploying...' : 'Deploy Contract'}
            </button>
            </div>
        </div>
        </main>
  )
}
