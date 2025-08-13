// SPDX-License-Identifier: MIT
pragma solidity ^0.8.25;

import "forge-std/Script.sol";
import "../src/locker.sol";

contract Deploy is Script {
        
       function run() external {

        vm.startBroadcast();

        Locker lockerContract = new Locker(
        );

        console.log("Locker contract deployed at:", address(lockerContract));

        vm.stopBroadcast();
    }
}