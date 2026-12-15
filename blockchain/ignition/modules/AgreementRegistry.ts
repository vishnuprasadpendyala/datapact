import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("AgreementRegistryModule", (m) => {
  const sender = m.getParameter("sender");
  const receiver = m.getParameter("receiver");

  const registry = m.contract("AgreementRegistry", [
    sender,
    receiver,
  ]);

  return { registry };
});
