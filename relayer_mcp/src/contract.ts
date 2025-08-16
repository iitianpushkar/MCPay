import ethers from "ethers";
import dotenv from "dotenv";
import {abi} from "./abi";

dotenv.config({ path: ".././.env" });

// Connect to blockchain
const provider = new ethers.WebSocketProvider(process.env.alchemy_rpc_url || "");
const wallet = new ethers.Wallet(process.env.relayer_private_key!, provider);

console.log("wallet:",wallet)

const contractAddress = process.env.locker_contract || "";
export const contract = new ethers.Contract(contractAddress, abi, wallet);

console.log("contract:", contract);