import * as anchor from "@coral-xyz/anchor";

describe("positions", () => {
  it("lists all positions", async () => {
    const program = anchor.workspace.Positions as anchor.Program;
    const all = await program.account.position.all();
    const filtered = await program.account
      .position.all([{ memcmp: { offset: 8, bytes: "abc" } }]);
    console.log(all.length, filtered.length);
  });
});
