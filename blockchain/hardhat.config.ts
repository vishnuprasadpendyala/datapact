import { defineConfig, configVariable } from "hardhat/config";
import toolbox from "@nomicfoundation/hardhat-toolbox-mocha-ethers";
// Network credentials are supplied through configuration variables, not committed values.
export default defineConfig({
  plugins: [toolbox],
  solidity: "0.8.28",
  networks: {
    localhost: {
      type: "http",
      chainType: "l1",
      url: "http://127.0.0.1:8545"
    },
    sepolia: {
      type: "http",
      chainType: "l1",
      url: configVariable("SEPOLIA_RPC_URL"),
      accounts: [configVariable("SENDER_PRIVATE_KEY")]
    }
  }
});
